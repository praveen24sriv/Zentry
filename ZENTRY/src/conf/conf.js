const env = import.meta.env;
export default {
  appwriteUrl: env.VITE_APPWRITE_ENDPOINT || env.VITE_APPWRITE_URL || "https://sgp.cloud.appwrite.io/v1",
  appwriteProjectId: env.VITE_APPWRITE_PROJECT_ID || "6b2904c60004954ae1e1",
  appwriteDatabaseId: env.VITE_APPWRITE_DATABASE_ID || "6b2904eb002ebcca1580",
  appwriteCollectionId: env.VITE_APPWRITE_COLLECTION_ID || "6b29050100355b209ce8",
  appwriteBucketId: env.VITE_APPWRITE_BUCKET_ID || "6b2905be003da7b11905",
};
