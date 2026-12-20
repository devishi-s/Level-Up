import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { S3Client } from "@aws-sdk/client-s3";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { awsRegion } from "@/lib/aws/config";

let dynamo: DynamoDBDocumentClient | null = null;
let s3: S3Client | null = null;
let bedrock: BedrockRuntimeClient | null = null;

export function dynamoClient(): DynamoDBDocumentClient {
  dynamo ??= DynamoDBDocumentClient.from(new DynamoDBClient({ region: awsRegion() }));
  return dynamo;
}

export function s3Client(): S3Client {
  s3 ??= new S3Client({ region: awsRegion() });
  return s3;
}

export function bedrockClient(): BedrockRuntimeClient {
  bedrock ??= new BedrockRuntimeClient({ region: awsRegion() });
  return bedrock;
}
