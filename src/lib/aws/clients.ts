import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { S3Client } from "@aws-sdk/client-s3";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { awsRegion } from "@/lib/aws/config";

let dynamo: DynamoDBDocumentClient | null = null;
let s3: S3Client | null = null;
let bedrock: BedrockRuntimeClient | null = null;

function clientConfig() {
  const region = awsRegion();
  const accessKeyId = process.env.LEVELUP_AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.LEVELUP_AWS_SECRET_ACCESS_KEY?.trim();
  return accessKeyId && secretAccessKey
    ? { region, credentials: { accessKeyId, secretAccessKey } }
    : { region };
}

export function dynamoClient(): DynamoDBDocumentClient {
  dynamo ??= DynamoDBDocumentClient.from(new DynamoDBClient(clientConfig()));
  return dynamo;
}

export function s3Client(): S3Client {
  s3 ??= new S3Client(clientConfig());
  return s3;
}

export function bedrockClient(): BedrockRuntimeClient {
  bedrock ??= new BedrockRuntimeClient(clientConfig());
  return bedrock;
}
