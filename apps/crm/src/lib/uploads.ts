import path from "node:path";

export const uploadsRoot = path.resolve(/* turbopackIgnore: true */ process.env.CRM_UPLOAD_DIR || "storage/uploads");
