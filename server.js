const express = require("express");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const path = require("path");
const session = require("express-session");
const axios = require("axios");
const User = require("./models/user");

const app = express();


app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
  secret: "mysecretkey",
  resave: false,
  saveUninitialized: false
}));


mongoose.connect("mongodb://127.0.0.1:27017/chatbotDB")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error(err));


app.get("/", (req, res) => res.sendFile(path.join(__dirname, "views", "login.html")));
app.get("/login", (req, res) => res.sendFile(path.join(__dirname, "views", "login.html")));
app.get("/register", (req, res) => res.sendFile(path.join(__dirname, "views", "register.html")));


app.get("/profile", async (req, res) => {
  if (!req.session.userId) return res.redirect("/login");

  const user = await User.findById(req.session.userId);

  if (!user.name || !user.age || !user.city) {
    return res.sendFile(path.join(__dirname, "views", "profile.html"));
  }

  res.sendFile(path.join(__dirname, "views", "chatbot.html")); // Chatbot page
});


app.post("/register", async (req, res) => {
  const { email, password } = req.body;
  const exists = await User.findOne({ email });
  if (exists) return res.send("Email already registered. <a href='/login'>Login</a>");

  const newUser = new User({ email, password });
  await newUser.save();

  req.session.userId = newUser._id;
  res.redirect("/profile");
});


app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email, password });
  if (!user) return res.send("Invalid email or password. <a href='/login'>Try again</a>");

  req.session.userId = user._id;
  res.redirect("/profile");
});


app.post("/profile", async (req, res) => {
  if (!req.session.userId) return res.redirect("/login");

  const { name, age, city } = req.body;
  await User.updateOne({ _id: req.session.userId }, { $set: { name, age, city } });

  res.redirect("/profile");
});


app.get("/chatbot", async (req, res) => {
  const userMsg = req.query.msg;
  try {
    const apiRes = await axios.get("https://api.quotable.io/random"); 
    const reply = `Here's a quote for you: "${apiRes.data.content}" - ${apiRes.data.author}`;
    res.json({ reply });
  } catch (err) {
    res.json({ reply: "Sorry, I couldn't get a response." });
  }
});

app.listen(3000, () => console.log("Server running at http://localhost:3000"));
