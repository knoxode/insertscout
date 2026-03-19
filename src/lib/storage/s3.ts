import {
  S3Client,
  PutObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { StorageBackend, StorageProvider } from "./types";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import fs from "fs";
import path from "path";
import os from "os";

import { BaseStorageProvider } from "./base";

type S3Config = {
  bucket: string;
  region: string;
  baseUrl?: string; // optional CDN / public URL
};

function makeS3Backend(config: S3Config): StorageBackend {
  const client = new S3Client({ region: config.region });
  const bucket = config.bucket;

  return {
    async uploadStream(destinationPath, stream) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: destinationPath,
          Body: stream,
        })
      );
    },

    async uploadBuffer(destinationPath, buffer) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: destinationPath,
          Body: buffer,
        })
      );
    },

    async copy(fromPath, toPath) {
      await client.send(
        new CopyObjectCommand({
          Bucket: bucket,
          CopySource: `${bucket}/${fromPath}`,
          Key: toPath,
        })
      );
    },

    async delete(p) {
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: p,
        }));
    },

    async exists(p) {
      try {
        await client.send(
          new HeadObjectCommand({
            Bucket: bucket,
            Key: p,
          })
        );
        return true;
      } catch {
        return false;
      }
    },

    async urlFor(p, opts) {
      const expires = opts?.expiresInSeconds ?? 3600;

      return getSignedUrl(
        client,
        new GetObjectCommand({
          Bucket: bucket,
          Key: p,
        }),
        { expiresIn: expires }
      );
    },
  };
}

export class S3StorageProvider extends BaseStorageProvider {
  constructor(
    backend: StorageBackend,
    private config: S3Config
  ) {
    super(backend);
  }

  async getPublicUrl(
    storedPath: string,
    options?: { expiresIn?: number }
  ): Promise<string> {
    // If you have a public CDN/base URL
    if (this.config.baseUrl) {
      return `${this.config.baseUrl}/${storedPath}`;
    }

    // Otherwise fallback to signed URL
    if (!this.backend.urlFor) {
      throw new Error("S3 backend missing urlFor()");
    }

    return this.backend.urlFor(storedPath, {
      expiresInSeconds: options?.expiresIn ?? 3600,
    });
  }

  async delete(storedPath: string): Promise<string> {
    if (this.backend?.delete) {
      try {
        await this.backend.delete(storedPath);
        return `Deleted: ${storedPath}`;
      } catch (e: any) {
        return `Error occurred during deletion: ${e.message ?? e}`;
      }
    } else {
      return `[STORAGE_PROVIDER INTERNAL ERROR]: Backend somehow doesn't have a deletion function`;
    }
  }

  async materializeToLocalPath(storedPath: string): Promise<string> {
    const tmpPath = path.join(
      os.tmpdir(),
      `s3-${Date.now()}-${path.basename(storedPath)}`
    );

    const client = new S3Client({ region: this.config.region });

    const res = await client.send(
      new GetObjectCommand({
        Bucket: this.config.bucket,
        Key: storedPath,
      })
    );

    if (!res.Body || !(res.Body instanceof Readable)) {
      throw new Error("Invalid S3 response body");
    }

    const ws = fs.createWriteStream(tmpPath);
    await pipeline(res.Body, ws);

    return tmpPath;
  }
}

export function makeS3StorageProvider(): StorageProvider {
  const config: S3Config = {
    bucket: process.env.S3_BUCKET!,
    region: process.env.S3_REGION!,
    baseUrl: process.env.S3_PUBLIC_BASE_URL, // optional
  };

  const backend = makeS3Backend(config);
  return new S3StorageProvider(backend, config);
}
