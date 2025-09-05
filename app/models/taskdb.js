import { client, ObjectId } from "../.server/mongo";

let db = client.db("ToDo");
let collection = db.collection("Task");

// Get all tasks
export async function getTasks() {
  return collection.find().toArray();
}

// Add new task
export async function addTask(taskDoc) {
  return collection.insertOne(taskDoc);
}

// Update a task by ID
export async function updateTask(id, update) {
  return collection.updateOne({ _id: new ObjectId(id) }, { $set: update });
}

// Delete a task by ID
export async function deleteTask(id) {
  return collection.deleteOne({ _id: ObjectId.createFromHexString(id) });
}
