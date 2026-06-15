import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  CreateBucketCommand,
  HeadBucketCommand,
} from '@aws-sdk/client-s3';
import type { TelemetryBlob } from '@marble-circuit/shared-types';

@Injectable()
export class TelemetryService implements OnModuleInit {
  private readonly logger = new Logger(TelemetryService.name);
  private readonly bucket = process.env.S3_BUCKET || 'marble-telemetry';
  private readonly client = new S3Client({
    region: 'us-east-1',
    endpoint: process.env.S3_ENDPOINT || 'http://localhost:9010',
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY || 'minio',
      secretAccessKey: process.env.S3_SECRET_KEY || 'minio123',
    },
  });

  async onModuleInit() {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.logger.log(`Created bucket ${this.bucket}`);
      } catch (err) {
        this.logger.warn(`Could not ensure bucket: ${String(err)}`);
      }
    }
  }

  async save(raceId: string, telemetry: TelemetryBlob): Promise<string> {
    const key = `telemetry/${raceId}.json`;
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: JSON.stringify(telemetry),
        ContentType: 'application/json',
      }),
    );
    return key;
  }

  async load(key: string): Promise<TelemetryBlob> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    const body = await response.Body?.transformToString();
    if (!body) {
      throw new Error('Empty telemetry object');
    }
    return JSON.parse(body) as TelemetryBlob;
  }
}
