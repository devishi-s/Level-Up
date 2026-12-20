// Amplify Hosting rejects environment variables that start with AWS_, so the app's own
// settings use a LEVELUP_ prefix. Credentials come from the SDK's default provider chain:
// AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY in .env.local locally, an IAM role when hosted.

export function awsRegion(): string {
  return process.env.LEVELUP_AWS_REGION ?? process.env.AWS_REGION ?? "us-east-1";
}

export function planTableName(): string | null {
  return process.env.LEVELUP_TABLE_NAME?.trim() || null;
}

export function pdfBucketName(): string | null {
  return process.env.LEVELUP_BUCKET_NAME?.trim() || null;
}

export function bedrockModelId(): string {
  return process.env.LEVELUP_BEDROCK_MODEL_ID?.trim() || "amazon.nova-lite-v1:0";
}

export function bedrockEnabled(): boolean {
  return process.env.LEVELUP_EXTRACTOR === "bedrock";
}
