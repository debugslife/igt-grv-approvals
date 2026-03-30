import { MongoClient } from "mongodb"

export async function connectDB() {
    const client = new MongoClient(process.env.MONGO_URI)
    await client.connect()
    global.db = client.db()
    console.log("🟢 MongoDB connected")
}
