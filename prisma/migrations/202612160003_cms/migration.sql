-- Additive only: nothing existing is changed or removed.
ALTER TABLE "ContentEntry" ADD COLUMN "hidden" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ContentEntry" ADD COLUMN "deletedAt" TIMESTAMP(3);

ALTER TABLE "MediaAsset" ADD COLUMN "width" INTEGER;
ALTER TABLE "MediaAsset" ADD COLUMN "height" INTEGER;
ALTER TABLE "MediaAsset" ADD COLUMN "blur" TEXT;

-- Uploads are already compressed; stored uncompressed, parts of a video can be read without loading all of it.
ALTER TABLE "MediaFile" ALTER COLUMN "bytes" SET STORAGE EXTERNAL;
