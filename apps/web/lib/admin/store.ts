import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Tiny JSON key-value store for admin data (overrides, extra apps, submissions, audit log).
 *  - DDB_TABLE set  -> DynamoDB (table with string partition key "pk"; AWS free tier covers this many times over)
 *  - otherwise      -> .data/admin.json on local disk (dev, or a VPS)
 */
export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  kind: "dynamodb" | "file";
}

const FILE = join(process.cwd(), ".data", "admin.json");

const fileStore: Store = {
  kind: "file",
  async get<T>(key: string) {
    try {
      return (JSON.parse(readFileSync(FILE, "utf8"))[key] ?? null) as T | null;
    } catch {
      return null;
    }
  },
  async set(key, value) {
    let all: Record<string, unknown> = {};
    try {
      all = JSON.parse(readFileSync(FILE, "utf8"));
    } catch { /* first write */ }
    all[key] = value;
    mkdirSync(dirname(FILE), { recursive: true });
    writeFileSync(FILE, JSON.stringify(all, null, 1));
  },
};

function dynamoStore(table: string): Store {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let doc: any;
  const client = async () => {
    if (!doc) {
      const [{ DynamoDBClient }, { DynamoDBDocumentClient }] = await Promise.all([import("@aws-sdk/client-dynamodb"), import("@aws-sdk/lib-dynamodb")]);
      doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.DDB_REGION || process.env.AWS_REGION || "us-east-1" }), { marshallOptions: { removeUndefinedValues: true } });
    }
    return doc;
  };
  return {
    kind: "dynamodb",
    async get<T>(key: string) {
      const { GetCommand } = await import("@aws-sdk/lib-dynamodb");
      const r = await (await client()).send(new GetCommand({ TableName: table, Key: { pk: key } }));
      return (r.Item?.value ?? null) as T | null;
    },
    async set(key, value) {
      const { PutCommand } = await import("@aws-sdk/lib-dynamodb");
      await (await client()).send(new PutCommand({ TableName: table, Item: { pk: key, value, updatedAt: new Date().toISOString() } }));
    },
  };
}

export const store: Store = process.env.DDB_TABLE ? dynamoStore(process.env.DDB_TABLE) : fileStore;
