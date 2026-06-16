import { FlareService } from "@flare-ts/core";
import { PrismaClient } from "@prisma/client";

export class PrismaService extends FlareService {
  public static override deps = [];

  readonly client = new PrismaClient();

  override async onStart(): Promise<void> {
    await this.client.$connect();
  }

  override async onStop(): Promise<void> {
    await this.client.$disconnect();
  }
}
