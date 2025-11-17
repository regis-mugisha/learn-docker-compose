const express = require("express");
const path = require("path");
const fs = require("fs");
const { MongoClient } = require("mongodb");

const app = express();
const port = 3000;

// MongoDB connection settings
const url = "mongodb://admin:password@localhost:27017"; // This is the service name from your docker-compose.yml
const dbName = "mydb";
const client = new MongoClient(url);

// Middleware to parse JSON bodies
app.use(express.json());

// Function to connect to the database
async function connectToDb() {
  try {
    await client.connect();
    console.log("Connected successfully to MongoDB");
    const db = client.db(dbName);
    const users = db.collection("users");
    // Create a sample user if the collection is empty
    const userCount = await users.countDocuments();
    if (userCount === 0) {
      await users.insertOne({
        name: "Anna Smith",
        email: "anna.smith@example.com",
        interests: "coding",
      });
      console.log("Created a sample user.");
    }
  } catch (error) {
    console.error("Failed to connect to MongoDB", error);
    process.exit(1);
  }
}

connectToDb();

// Route to serve the main HTML file
app.get("/", function (req, res) {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Route to get the user profile data
app.get("/get-profile", async function (req, res) {
  try {
    const db = client.db(dbName);
    const users = db.collection("users");
    const user = await users.findOne({ email: "anna.smith@example.com" }); // Find one user
    res.json(user);
  } catch (error) {
    console.error("Error fetching profile:", error);
    res.status(500).send("Error fetching profile data");
  }
});

// Route to update the user profile
app.post("/update-profile", async function (req, res) {
  const { name, email, interests } = req.body;

  try {
    const db = client.db(dbName);
    const users = db.collection("users");

    const result = await users.updateOne(
      { email: email }, // Find the user by their original email
      { $set: { name: name, interests: interests } }
    );

    if (result.matchedCount > 0) {
      console.log("Profile updated successfully");
      res.json({ message: "Profile updated successfully" });
    } else {
      res.status(404).send("User not found");
    }
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).send("Error updating profile");
  }
});

// Route to serve the profile picture
app.get("/profile-picture", function (req, res) {
  const imagePath = path.join(__dirname, "images/profile-1.jpg");
  try {
    const img = fs.readFileSync(imagePath);
    res.writeHead(200, { "Content-Type": "image/jpeg" });
    res.end(img, "binary");
  } catch (error) {
    console.error("Error reading profile picture:", error);
    res.status(404).send("Image not found");
  }
});

app.listen(port, function () {
  console.log(`Server listening on http://localhost:${port}`);
});
