// One-time AWS setup for Level Up. Run with: npm run aws:setup
// Creates the DynamoDB table and private S3 bucket named in .env.local, then checks Bedrock.
// Safe to re-run: anything that already exists is left as it is.

import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import {
  CreateTableCommand,
  DescribeTableCommand,
  DescribeTimeToLiveCommand,
  DynamoDBClient,
  UpdateTimeToLiveCommand,
  waitUntilTableExists,
} from "@aws-sdk/client-dynamodb";
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketEncryptionCommand,
  PutBucketLifecycleConfigurationCommand,
  PutPublicAccessBlockCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const region = process.env.LEVELUP_AWS_REGION ?? "us-east-1";
const table = process.env.LEVELUP_TABLE_NAME?.trim();
const bucket = process.env.LEVELUP_BUCKET_NAME?.trim();
const modelId = process.env.LEVELUP_BEDROCK_MODEL_ID?.trim() || "amazon.nova-lite-v1:0";
const PDF_EXPIRY_DAYS = 30;

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
  fail("AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY are missing from .env.local.");
}
if (!table) fail("LEVELUP_TABLE_NAME is missing from .env.local.");
if (!bucket) fail("LEVELUP_BUCKET_NAME is missing from .env.local.");

async function setUpTable() {
  const dynamo = new DynamoDBClient({ region });
  try {
    await dynamo.send(new DescribeTableCommand({ TableName: table }));
    console.log(`✓ DynamoDB table "${table}" already exists.`);
  } catch (error) {
    if (error.name !== "ResourceNotFoundException") throw error;
    await dynamo.send(
      new CreateTableCommand({
        TableName: table,
        BillingMode: "PAY_PER_REQUEST",
        AttributeDefinitions: [{ AttributeName: "planId", AttributeType: "S" }],
        KeySchema: [{ AttributeName: "planId", KeyType: "HASH" }],
      }),
    );
    console.log(`… creating DynamoDB table "${table}" (on-demand billing)…`);
    await waitUntilTableExists({ client: dynamo, maxWaitTime: 120 }, { TableName: table });
    console.log(`✓ DynamoDB table "${table}" created.`);
  }

  const ttl = await dynamo.send(new DescribeTimeToLiveCommand({ TableName: table }));
  const status = ttl.TimeToLiveDescription?.TimeToLiveStatus;
  if (status === "ENABLED" || status === "ENABLING") {
    console.log("✓ Old plans expire automatically after 180 days.");
  } else {
    await dynamo.send(
      new UpdateTimeToLiveCommand({
        TableName: table,
        TimeToLiveSpecification: { AttributeName: "expiresAt", Enabled: true },
      }),
    );
    console.log("✓ Turned on automatic expiry for old plans (180 days).");
  }
}

async function setUpBucket() {
  const s3 = new S3Client({ region });
  try {
    await s3.send(new HeadBucketCommand({ Bucket: bucket }));
    console.log(`✓ S3 bucket "${bucket}" already exists.`);
  } catch (error) {
    const code = error.$metadata?.httpStatusCode;
    if (code === 403) {
      fail(`The bucket name "${bucket}" is taken by another AWS account. Pick a different LEVELUP_BUCKET_NAME.`);
    }
    if (code !== 404 && error.name !== "NotFound") throw error;
    await s3.send(
      new CreateBucketCommand(
        region === "us-east-1"
          ? { Bucket: bucket }
          : { Bucket: bucket, CreateBucketConfiguration: { LocationConstraint: region } },
      ),
    );
    console.log(`✓ S3 bucket "${bucket}" created.`);
  }

  await s3.send(
    new PutPublicAccessBlockCommand({
      Bucket: bucket,
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        IgnorePublicAcls: true,
        BlockPublicPolicy: true,
        RestrictPublicBuckets: true,
      },
    }),
  );
  await s3.send(
    new PutBucketEncryptionCommand({
      Bucket: bucket,
      ServerSideEncryptionConfiguration: {
        Rules: [{ ApplyServerSideEncryptionByDefault: { SSEAlgorithm: "AES256" } }],
      },
    }),
  );
  await s3.send(
    new PutBucketLifecycleConfigurationCommand({
      Bucket: bucket,
      LifecycleConfiguration: {
        Rules: [
          {
            ID: "expire-uploaded-pdfs",
            Status: "Enabled",
            Filter: { Prefix: "plans/" },
            Expiration: { Days: PDF_EXPIRY_DAYS },
          },
        ],
      },
    }),
  );
  console.log(`✓ Bucket is private, encrypted, and deletes PDFs after ${PDF_EXPIRY_DAYS} days.`);
}

async function checkBedrock() {
  const bedrock = new BedrockRuntimeClient({ region });
  const response = await bedrock.send(
    new ConverseCommand({
      modelId,
      messages: [{ role: "user", content: [{ text: "Reply with the single word OK." }] }],
      inferenceConfig: { maxTokens: 10, temperature: 0 },
    }),
  );
  const reply = (response.output?.message?.content ?? []).map((block) => block.text ?? "").join("");
  console.log(`✓ Bedrock model "${modelId}" replied: ${reply.trim() || "(empty)"}`);
}

try {
  console.log(`Setting up Level Up in ${region}…\n`);
  await setUpTable();
  await setUpBucket();
  await checkBedrock();
  console.log("\nAll set. Restart `npm run dev` so the app picks up .env.local.");
} catch (error) {
  if (error.name === "AccessDeniedException" || error.name === "AccessDenied" || error.$metadata?.httpStatusCode === 403) {
    fail(`AWS denied access (${error.name}). Check that your IAM user has the right permissions.\n  ${error.message}`);
  }
  fail(`${error.name}: ${error.message}`);
}
