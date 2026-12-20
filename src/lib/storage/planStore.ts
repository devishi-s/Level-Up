import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { dynamoClient, s3Client } from "@/lib/aws/clients";
import { pdfBucketName, planTableName } from "@/lib/aws/config";
import { parsePlanSessionJson, type PlanSession } from "@/lib/session/sessionShape";

const PLAN_TTL_DAYS = 180;
const MAX_SESSION_BYTES = 350 * 1024;

export function planStorageEnabled(): boolean {
  return planTableName() !== null;
}

function pdfPrefix(planId: string): string {
  return `plans/${planId}/`;
}

export async function loadPlan(planId: string): Promise<PlanSession | null> {
  const table = planTableName();
  if (!table) return null;
  const result = await dynamoClient().send(
    new GetCommand({ TableName: table, Key: { planId } }),
  );
  const raw = result.Item?.session;
  return typeof raw === "string" ? parsePlanSessionJson(raw) : null;
}

export async function savePlan(planId: string, session: PlanSession): Promise<void> {
  const table = planTableName();
  if (!table) return;
  const raw = JSON.stringify(session);
  if (Buffer.byteLength(raw) > MAX_SESSION_BYTES) {
    throw new Error("This plan is too large to save.");
  }
  const now = Date.now();
  await dynamoClient().send(
    new PutCommand({
      TableName: table,
      Item: {
        planId,
        session: raw,
        updatedAt: new Date(now).toISOString(),
        expiresAt: Math.floor(now / 1000) + PLAN_TTL_DAYS * 24 * 60 * 60,
      },
    }),
  );
}

export async function savePdf(
  planId: string,
  fileName: string,
  bytes: Uint8Array,
): Promise<void> {
  const bucket = pdfBucketName();
  if (!bucket) return;
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "resume.pdf";
  await s3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: `${pdfPrefix(planId)}pdfs/${Date.now()}-${safeName}`,
      Body: bytes,
      ContentType: "application/pdf",
    }),
  );
}

async function deletePdfs(planId: string): Promise<void> {
  const bucket = pdfBucketName();
  if (!bucket) return;
  let token: string | undefined;
  do {
    const page = await s3Client().send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: pdfPrefix(planId),
        ContinuationToken: token,
      }),
    );
    const keys = (page.Contents ?? []).flatMap((item) => (item.Key ? [{ Key: item.Key }] : []));
    if (keys.length > 0) {
      await s3Client().send(
        new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: keys, Quiet: true } }),
      );
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
}

export async function deletePlanData(planId: string): Promise<void> {
  const table = planTableName();
  await Promise.all([
    table
      ? dynamoClient().send(new DeleteCommand({ TableName: table, Key: { planId } }))
      : Promise.resolve(),
    deletePdfs(planId),
  ]);
}
