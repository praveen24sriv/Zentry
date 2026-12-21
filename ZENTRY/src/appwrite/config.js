import {variants,compress} from "./images";
import conf from "../conf/conf.js";
import { Client, ID, Databases, Storage, Query } from "appwrite";
import { Permission, Role } from "appwrite";

export function permissions(uid, status) {
  const owner = Role.user(uid);
  return [Permission.read(status === "active" ? Role.any() : owner),
    Permission.update(owner), Permission.delete(owner)];
}

export class Service {
  client = new Client();
  databases;
  bucket;

  constructor() {
    this.client
      .setEndpoint(conf.appwriteUrl)
      .setProject(conf.appwriteProjectId);
    this.databases = new Databases(this.client);
    this.bucket = new Storage(this.client);
  }

  async createPost({ title, slug, content, featuredImage, status, userId }) {
    try {
      return await this.databases.createDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        slug,
        {
          title,
          content,
          featuredImage,
          status,
          userID: userId,
        }, permissions(userId, status)
      );
    } catch (error) {
      console.log("Appwrite serive :: createPost :: error", error);
    }
  }

  async updatePost(slug, { title, content, featuredImage, status, userId }) {
    try {
      return await this.databases.updateDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        slug,
        {
          title,
          content,
          featuredImage,
          status,
        }, permissions(userId, status)
      );
    } catch (error) {
      console.log("Appwrite serive :: updatePost :: error", error);
    }
  }

  async deletePost(slug) {
    try {
      await this.databases.deleteDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        slug
      );
      return true;
    } catch (error) {
      console.log("Appwrite serive :: deletePost :: error", error);
      return false;
    }
  }

  async getPost(slug) {
    try {
      return await this.databases.getDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        slug
      );
    } catch (error) {
      console.log("Appwrite serive :: getPost :: error", error);
      return false;
    }
  }

  async getPosts(queries = [Query.equal("status", "active")]) {
    try {
      return await this.databases.listDocuments(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        queries
      );
    } catch (error) {
      console.log("Appwrite serive :: getPosts :: error", error);
      return false;
    }
  }

  // file upload service

  async uploadFile(file, uid) {
    const files = await compress(file);
    const id="cover_"+ID.unique().slice(0,20);
    const [cover,thumb]=variants(id);
    const upload=(key,file)=>this.bucket.createFile(conf.appwriteBucketId,key,file,permissions(uid,"inactive"));
    const result=await upload(cover,files[0]);
    try {await upload(thumb,files[1]);return result}
    catch(error){await this.deleteFile(cover);throw error}
  }

  async setImageAccess(id, uid, status) {
    const results=await Promise.allSettled(variants(id).map(key=>
      this.bucket.updateFile(conf.appwriteBucketId,key,undefined,permissions(uid,status))));
    const failed=results.find(r=>r.status==="rejected");
    if(failed)throw failed.reason;
  }

  async deleteFile(id) {
    const results=await Promise.allSettled(variants(id).map(key=>this.bucket.deleteFile(conf.appwriteBucketId,key)));
    return results.every(r=>r.status==="fulfilled");
  }

  getThumbnail(id){
    return this.getFilePreview(variants(id).at(-1));
  }

  getFilePreview(fileId) {
    return this.bucket.getFileView(conf.appwriteBucketId, fileId);
  }
}

const service = new Service();
export default service;
