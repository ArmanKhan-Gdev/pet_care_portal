// =====================================================
// Happy Paws - Pet Care Appointment Portal
// Technologies: HTML, CSS, JavaScript (data saved in localStorage)
// =====================================================

// ---------- Fixed data: service providers ----------
var providers = [
  {
    id: 1,
    name: "Dr. Sharma's Vet Clinic",
    type: "Veterinarian",
    bio: "Experienced vet for dogs, cats and small pets. Open Monday to Saturday.",
    services: [
      { name: "General Checkup", price: 500 },
      { name: "Vaccination", price: 800 },
      { name: "Dental Care", price: 1200 }
    ],
    slots: ["10:00 AM", "11:00 AM", "12:00 PM", "04:00 PM"]
  },
  {
    id: 2,
    name: "Fluffy Paws Grooming",
    type: "Groomer",
    bio: "Gentle grooming for all breeds. We keep your pet clean and happy.",
    services: [
      { name: "Bath and Brush", price: 600 },
      { name: "Haircut", price: 900 },
      { name: "Nail Trimming", price: 300 }
    ],
    slots: ["09:00 AM", "11:00 AM", "02:00 PM", "05:00 PM"]
  },
  {
    id: 3,
    name: "Buddy Training Academy",
    type: "Trainer",
    bio: "Professional trainers for puppies and adult dogs.",
    services: [
      { name: "Basic Obedience", price: 1500 },
      { name: "Puppy Training", price: 2000 },
      { name: "Behaviour Correction", price: 2500 }
    ],
    slots: ["08:00 AM", "10:00 AM", "03:00 PM"]
  },
  {
    id: 4,
    name: "City Pet Hospital",
    type: "Veterinarian",
    bio: "Pet hospital with modern equipment and a friendly team.",
    services: [
      { name: "Health Checkup", price: 700 },
      { name: "Emergency Consultation", price: 1000 },
      { name: "Surgery Consultation", price: 1500 }
    ],
    slots: ["09:30 AM", "12:30 PM", "03:30 PM", "06:00 PM"]
  }
];

var ADMIN_EMAIL = "admin@petcare.com";
var ADMIN_PASSWORD = "admin123";

var currentPage = "home";

// pages which only a logged in pet owner can open
var userPages = ["pets", "book", "appointments", "history", "notifications"];


// =====================================================
// Helper functions
// =====================================================

// read data from localStorage
function getData(key, fallback) {
  try {
    var value = localStorage.getItem(key);
    if (value === null) {
      return fallback;
    }
    return JSON.parse(value);
  } catch (e) {
    return fallback;
  }
}

// save data to localStorage
function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    alert("Sorry, data could not be saved in this browser.");
  }
}

// stop html tags typed by user from breaking the page
function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// convert a Date object to yyyy-mm-dd
function dateToString(d) {
  var month = String(d.getMonth() + 1).padStart(2, "0");
  var day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + month + "-" + day;
}

function todayString() {
  return dateToString(new Date());
}

function tomorrowString() {
  var d = new Date();
  d.setDate(d.getDate() + 1);
  return dateToString(d);
}

// convert "04:00 PM" into minutes after midnight
function slotToMinutes(slot) {
  var parts = slot.split(" ");
  var hm = parts[0].split(":");
  var hours = parseInt(hm[0], 10);
  var minutes = parseInt(hm[1], 10);
  if (parts[1] === "PM" && hours !== 12) {
    hours = hours + 12;
  }
  if (parts[1] === "AM" && hours === 12) {
    hours = 0;
  }
  return hours * 60 + minutes;
}

// sort appointments by date and then by time
function sortAppointments(list) {
  return list.sort(function (a, b) {
    if (a.date < b.date) return -1;
    if (a.date > b.date) return 1;
    return slotToMinutes(a.time) - slotToMinutes(b.time);
  });
}

function getProviderById(id) {
  for (var i = 0; i < providers.length; i++) {
    if (providers[i].id === Number(id)) {
      return providers[i];
    }
  }
  return null;
}

function getCurrentUser() {
  return getData("currentUser", null);
}

function getAllAppointments() {
  return getData("appointments", []);
}

function getUserPets(email) {
  var allPets = getData("pets", []);
  return allPets.filter(function (p) {
    return p.ownerEmail === email;
  });
}

function getUserAppointments(email) {
  return getAllAppointments().filter(function (a) {
    return a.ownerEmail === email;
  });
}

// add a notification message for a user
function addNotification(email, message) {
  var list = getData("notifications", []);
  list.push({
    email: email,
    message: message,
    time: new Date().toLocaleString()
  });
  saveData("notifications", list);
}

function setDisplay(selector, show) {
  var items = document.querySelectorAll(selector);
  for (var i = 0; i < items.length; i++) {
    items[i].style.display = show ? "inline-block" : "none";
  }
}


// =====================================================
// Navigation and page switching
// =====================================================

function updateNav() {
  var user = getCurrentUser();
  var isUser = user !== null && user.role === "user";
  var isAdmin = user !== null && user.role === "admin";

  setDisplay(".user-only", isUser);
  setDisplay(".admin-only", isAdmin);
  setDisplay(".guest-only", user === null);
  setDisplay(".logged-in", user !== null);

  var welcome = document.getElementById("welcomeText");
  if (user === null) {
    welcome.textContent = "";
  } else if (isAdmin) {
    welcome.textContent = "Logged in as Admin";
  } else {
    welcome.textContent = "Welcome, " + user.name + "!";
  }

  // show number of messages on the notifications button
  var count = document.getElementById("notifCount");
  if (isUser) {
    var messages = getData("notifications", []).filter(function (n) {
      return n.email === user.email;
    });
    count.textContent = messages.length > 0 ? "(" + messages.length + ")" : "";
  } else {
    count.textContent = "";
  }
}

function showSection(name) {
  var user = getCurrentUser();

  // check access
  if (userPages.indexOf(name) !== -1) {
    if (user === null) {
      alert("Please login first.");
      name = "login";
    } else if (user.role === "admin") {
      alert("This page is only for pet owners.");
      name = "admin";
    }
  }
  if (name === "admin" && (user === null || user.role !== "admin")) {
    alert("Only the admin can open this page.");
    name = user === null ? "login" : "home";
  }

  // hide all pages, then show the selected one
  var pages = document.querySelectorAll(".page");
  for (var i = 0; i < pages.length; i++) {
    pages[i].style.display = "none";
  }
  document.getElementById(name).style.display = "block";
  currentPage = name;

  updateNav();

  // load the data of the selected page
  if (name === "services") renderServices();
  if (name === "pets") renderPets();
  if (name === "book") setupBookForm();
  if (name === "appointments") renderAppointments();
  if (name === "history") renderHistory();
  if (name === "notifications") renderNotifications();
  if (name === "admin") renderAdmin();

  window.scrollTo(0, 0);
}


// =====================================================
// Register, Login, Logout
// =====================================================

function handleRegister(event) {
  event.preventDefault();

  var name = document.getElementById("regName").value.trim();
  var email = document.getElementById("regEmail").value.trim().toLowerCase();
  var password = document.getElementById("regPassword").value;

  if (name === "" || email === "" || password === "") {
    alert("Please fill all the fields.");
    return;
  }

  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    alert("Please enter a valid email address.");
    return;
  }

  if (password.length < 4) {
    alert("Password must be at least 4 characters long.");
    return;
  }

  var users = getData("users", []);
  var alreadyExists = email === ADMIN_EMAIL;
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email) {
      alreadyExists = true;
    }
  }
  if (alreadyExists) {
    alert("This email is already registered. Please login.");
    return;
  }

  users.push({ name: name, email: email, password: password });
  saveData("users", users);

  saveData("currentUser", { name: name, email: email, role: "user" });
  document.getElementById("registerForm").reset();
  alert("Registration successful! Now add your pet.");
  showSection("pets");
}

function handleLogin(event) {
  event.preventDefault();

  var email = document.getElementById("loginEmail").value.trim().toLowerCase();
  var password = document.getElementById("loginPassword").value;

  if (email === "" || password === "") {
    alert("Please enter email and password.");
    return;
  }

  // admin login
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    saveData("currentUser", { name: "Admin", email: ADMIN_EMAIL, role: "admin" });
    document.getElementById("loginForm").reset();
    showSection("admin");
    return;
  }

  // normal user login
  var users = getData("users", []);
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email && users[i].password === password) {
      saveData("currentUser", { name: users[i].name, email: email, role: "user" });
      document.getElementById("loginForm").reset();
      showSection("services");
      return;
    }
  }

  alert("Wrong email or password.");
}

function logout() {
  try {
    localStorage.removeItem("currentUser");
  } catch (e) {
    // nothing to do
  }
  alert("You have been logged out.");
  showSection("home");
}


// =====================================================
// Services page
// =====================================================

function renderServices() {
  var filter = document.getElementById("typeFilter").value;
  var html = "";
  var found = 0;

  for (var i = 0; i < providers.length; i++) {
    var p = providers[i];
    if (filter !== "All" && p.type !== filter) {
      continue;
    }
    found++;

    html += '<div class="provider-box">';
    html += "<h3>" + esc(p.name) + "</h3>";
    html += "<p><b>Type:</b> " + esc(p.type) + "</p>";
    html += "<p>" + esc(p.bio) + "</p>";
    html += "<b>Services:</b><ul>";
    for (var j = 0; j < p.services.length; j++) {
      html += "<li>" + esc(p.services[j].name) + " - ₹" + p.services[j].price + "</li>";
    }
    html += "</ul>";
    html += "<p><b>Available time slots:</b> " + esc(p.slots.join(", ")) + "</p>";
    html += '<button onclick="goToBook(' + p.id + ')">Book Now</button>';
    html += "</div>";
  }

  if (found === 0) {
    html = "<p>No providers found.</p>";
  }
  document.getElementById("providerList").innerHTML = html;
}

// open booking page with the provider already selected
function goToBook(providerId) {
  showSection("book");
  if (currentPage === "book") {
    document.getElementById("bookProvider").value = String(providerId);
    updateServiceOptions();
    updateTimeOptions();
  }
}


// =====================================================
// Pets page
// =====================================================

function handleAddPet(event) {
  event.preventDefault();

  var user = getCurrentUser();
  if (user === null || user.role !== "user") {
    alert("Please login first.");
    return;
  }

  var name = document.getElementById("petName").value.trim();
  var type = document.getElementById("petType").value;
  var breed = document.getElementById("petBreed").value.trim();
  var ageText = document.getElementById("petAge").value;

  if (name === "" || breed === "" || ageText === "") {
    alert("Please fill all the pet details.");
    return;
  }

  var age = Number(ageText);
  if (isNaN(age) || age < 0 || age > 40) {
    alert("Please enter a valid age between 0 and 40.");
    return;
  }

  var pets = getData("pets", []);
  pets.push({
    id: Date.now(),
    ownerEmail: user.email,
    name: name,
    type: type,
    breed: breed,
    age: age
  });
  saveData("pets", pets);

  document.getElementById("petForm").reset();
  renderPets();
}

function renderPets() {
  var user = getCurrentUser();
  if (user === null) return;

  var pets = getUserPets(user.email);
  if (pets.length === 0) {
    document.getElementById("petList").innerHTML = "<p>You have not added any pets yet.</p>";
    return;
  }

  var html = '<div class="table-wrap"><table>';
  html += "<tr><th>Name</th><th>Type</th><th>Breed</th><th>Age (years)</th><th>Action</th></tr>";
  for (var i = 0; i < pets.length; i++) {
    html += "<tr>";
    html += "<td>" + esc(pets[i].name) + "</td>";
    html += "<td>" + esc(pets[i].type) + "</td>";
    html += "<td>" + esc(pets[i].breed) + "</td>";
    html += "<td>" + esc(pets[i].age) + "</td>";
    html += '<td><button class="delete-btn small-btn" onclick="deletePet(' + pets[i].id + ')">Delete</button></td>';
    html += "</tr>";
  }
  html += "</table></div>";
  document.getElementById("petList").innerHTML = html;
}

function deletePet(petId) {
  var appointments = getAllAppointments();
  for (var i = 0; i < appointments.length; i++) {
    var a = appointments[i];
    if (a.petId === petId && (a.status === "Pending" || a.status === "Confirmed")) {
      alert("This pet has an active appointment. Cancel the appointment first.");
      return;
    }
  }

  if (!confirm("Are you sure you want to delete this pet?")) {
    return;
  }

  var pets = getData("pets", []).filter(function (p) {
    return p.id !== petId;
  });
  saveData("pets", pets);
  renderPets();
}


// =====================================================
// Book appointment page
// =====================================================

function setupBookForm() {
  var user = getCurrentUser();
  if (user === null) return;

  // pets dropdown
  var pets = getUserPets(user.email);
  var petSelect = document.getElementById("bookPet");
  var message = document.getElementById("noPetMessage");
  petSelect.innerHTML = "";

  if (pets.length === 0) {
    petSelect.innerHTML = '<option value="">-- No pets added --</option>';
    message.textContent = "Please add a pet in the 'My Pets' page before booking.";
  } else {
    message.textContent = "";
    for (var i = 0; i < pets.length; i++) {
      var opt = document.createElement("option");
      opt.value = String(pets[i].id);
      opt.textContent = pets[i].name + " (" + pets[i].type + ")";
      petSelect.appendChild(opt);
    }
  }

  // providers dropdown
  var providerSelect = document.getElementById("bookProvider");
  providerSelect.innerHTML = '<option value="">-- Select provider --</option>';
  for (var j = 0; j < providers.length; j++) {
    var o = document.createElement("option");
    o.value = String(providers[j].id);
    o.textContent = providers[j].name + " (" + providers[j].type + ")";
    providerSelect.appendChild(o);
  }

  // date: cannot select a past date
  var dateInput = document.getElementById("bookDate");
  dateInput.min = todayString();
  dateInput.value = "";

  document.getElementById("bookNotes").value = "";

  updateServiceOptions();
  updateTimeOptions();
}

// fill the service dropdown for the selected provider
function updateServiceOptions() {
  var providerId = document.getElementById("bookProvider").value;
  var serviceSelect = document.getElementById("bookService");
  serviceSelect.innerHTML = "";

  var provider = getProviderById(providerId);
  if (provider === null) {
    serviceSelect.innerHTML = '<option value="">-- Select provider first --</option>';
    return;
  }

  for (var i = 0; i < provider.services.length; i++) {
    var opt = document.createElement("option");
    opt.value = provider.services[i].name;
    opt.textContent = provider.services[i].name + " - ₹" + provider.services[i].price;
    serviceSelect.appendChild(opt);
  }
}

// fill the time dropdown with slots that are still free
function updateTimeOptions() {
  var providerId = document.getElementById("bookProvider").value;
  var date = document.getElementById("bookDate").value;
  var timeSelect = document.getElementById("bookTime");
  timeSelect.innerHTML = "";

  var provider = getProviderById(providerId);
  if (provider === null || date === "") {
    timeSelect.innerHTML = '<option value="">-- Select provider and date first --</option>';
    return;
  }

  var appointments = getAllAppointments();
  var now = new Date();
  var nowMinutes = now.getHours() * 60 + now.getMinutes();
  var count = 0;

  for (var i = 0; i < provider.slots.length; i++) {
    var slot = provider.slots[i];

    // skip slots already booked
    var taken = false;
    for (var j = 0; j < appointments.length; j++) {
      var a = appointments[j];
      if (a.providerId === provider.id && a.date === date && a.time === slot && a.status !== "Cancelled") {
        taken = true;
      }
    }

    // skip slots that are already over today
    var over = date === todayString() && slotToMinutes(slot) <= nowMinutes;

    if (!taken && !over) {
      var opt = document.createElement("option");
      opt.value = slot;
      opt.textContent = slot;
      timeSelect.appendChild(opt);
      count++;
    }
  }

  if (count === 0) {
    timeSelect.innerHTML = '<option value="">No slots available on this date</option>';
  }
}

function handleBook(event) {
  event.preventDefault();

  var user = getCurrentUser();
  if (user === null || user.role !== "user") {
    alert("Please login first.");
    return;
  }

  var petId = Number(document.getElementById("bookPet").value);
  var providerId = document.getElementById("bookProvider").value;
  var service = document.getElementById("bookService").value;
  var date = document.getElementById("bookDate").value;
  var time = document.getElementById("bookTime").value;
  var notes = document.getElementById("bookNotes").value.trim();

  if (!petId) {
    alert("Please add and select a pet first.");
    return;
  }
  if (providerId === "") {
    alert("Please select a provider.");
    return;
  }
  if (service === "") {
    alert("Please select a service.");
    return;
  }
  if (date === "") {
    alert("Please select a date.");
    return;
  }
  if (date < todayString()) {
    alert("You cannot book an appointment in the past.");
    return;
  }
  if (time === "") {
    alert("Please select an available time.");
    return;
  }

  var provider = getProviderById(providerId);
  var pets = getUserPets(user.email);
  var pet = null;
  for (var i = 0; i < pets.length; i++) {
    if (pets[i].id === petId) {
      pet = pets[i];
    }
  }
  if (provider === null || pet === null) {
    alert("Something went wrong. Please try again.");
    return;
  }

  // check double booking
  var appointments = getAllAppointments();
  for (var j = 0; j < appointments.length; j++) {
    var a = appointments[j];
    if (a.status === "Cancelled") continue;

    if (a.providerId === provider.id && a.date === date && a.time === time) {
      alert("Sorry, this time slot has just been booked. Please choose another time.");
      updateTimeOptions();
      return;
    }
    if (a.petId === pet.id && a.date === date && a.time === time) {
      alert("This pet already has another appointment at the same date and time.");
      return;
    }
  }

  // find price of the service
  var price = 0;
  for (var k = 0; k < provider.services.length; k++) {
    if (provider.services[k].name === service) {
      price = provider.services[k].price;
    }
  }

  appointments.push({
    id: Date.now(),
    ownerEmail: user.email,
    ownerName: user.name,
    petId: pet.id,
    petName: pet.name,
    providerId: provider.id,
    providerName: provider.name,
    service: service,
    price: price,
    date: date,
    time: time,
    notes: notes,
    status: "Pending"
  });
  saveData("appointments", appointments);

  addNotification(user.email, "Your appointment for " + pet.name + " (" + service + ") at " +
    provider.name + " on " + date + " at " + time + " is booked. Status: Pending.");

  alert("Appointment booked successfully!");
  showSection("appointments");
}


// =====================================================
// My appointments and history
// =====================================================

function renderAppointments() {
  var user = getCurrentUser();
  if (user === null) return;

  var list = getUserAppointments(user.email).filter(function (a) {
    return a.status === "Pending" || a.status === "Confirmed";
  });
  list = sortAppointments(list);

  if (list.length === 0) {
    document.getElementById("appointmentList").innerHTML =
      "<p>You have no upcoming appointments.</p>";
    return;
  }

  var html = '<div class="table-wrap"><table>';
  html += "<tr><th>Pet</th><th>Provider</th><th>Service</th><th>Price</th><th>Date</th><th>Time</th><th>Status</th><th>Action</th></tr>";
  for (var i = 0; i < list.length; i++) {
    var a = list[i];
    html += "<tr>";
    html += "<td>" + esc(a.petName) + "</td>";
    html += "<td>" + esc(a.providerName) + "</td>";
    html += "<td>" + esc(a.service) + "</td>";
    html += "<td>₹" + a.price + "</td>";
    html += "<td>" + esc(a.date) + "</td>";
    html += "<td>" + esc(a.time) + "</td>";
    html += '<td class="status-' + a.status + '">' + a.status + "</td>";
    html += '<td><button class="delete-btn small-btn" onclick="cancelAppointment(' + a.id + ')">Cancel</button></td>';
    html += "</tr>";
  }
  html += "</table></div>";
  document.getElementById("appointmentList").innerHTML = html;
}

function cancelAppointment(id) {
  if (!confirm("Do you really want to cancel this appointment?")) {
    return;
  }

  var appointments = getAllAppointments();
  for (var i = 0; i < appointments.length; i++) {
    if (appointments[i].id === id) {
      appointments[i].status = "Cancelled";
      addNotification(appointments[i].ownerEmail, "You cancelled the appointment for " +
        appointments[i].petName + " on " + appointments[i].date + " at " + appointments[i].time + ".");
    }
  }
  saveData("appointments", appointments);
  renderAppointments();
  updateNav();
}

function renderHistory() {
  var user = getCurrentUser();
  if (user === null) return;

  var list = getUserAppointments(user.email).filter(function (a) {
    return a.status === "Completed" || a.status === "Cancelled";
  });
  list = sortAppointments(list).reverse();

  if (list.length === 0) {
    document.getElementById("historyList").innerHTML =
      "<p>No service history yet. Completed appointments will appear here.</p>";
    return;
  }

  var html = '<div class="table-wrap"><table>';
  html += "<tr><th>Pet</th><th>Provider</th><th>Service</th><th>Price</th><th>Date</th><th>Time</th><th>Status</th></tr>";
  for (var i = 0; i < list.length; i++) {
    var a = list[i];
    html += "<tr>";
    html += "<td>" + esc(a.petName) + "</td>";
    html += "<td>" + esc(a.providerName) + "</td>";
    html += "<td>" + esc(a.service) + "</td>";
    html += "<td>₹" + a.price + "</td>";
    html += "<td>" + esc(a.date) + "</td>";
    html += "<td>" + esc(a.time) + "</td>";
    html += '<td class="status-' + a.status + '">' + a.status + "</td>";
    html += "</tr>";
  }
  html += "</table></div>";
  document.getElementById("historyList").innerHTML = html;
}


// =====================================================
// Notifications
// =====================================================

function renderNotifications() {
  var user = getCurrentUser();
  if (user === null) return;

  // reminders for appointments today and tomorrow
  var today = todayString();
  var tomorrow = tomorrowString();
  var reminderHtml = "";

  var upcoming = getUserAppointments(user.email).filter(function (a) {
    return (a.status === "Pending" || a.status === "Confirmed") &&
           (a.date === today || a.date === tomorrow);
  });
  upcoming = sortAppointments(upcoming);

  for (var i = 0; i < upcoming.length; i++) {
    var a = upcoming[i];
    var when = a.date === today ? "TODAY" : "TOMORROW";
    reminderHtml += '<div class="message-box">Reminder: ' + esc(a.petName) + " has " +
      esc(a.service) + " at " + esc(a.providerName) + " " + when + " at " + esc(a.time) + ".</div>";
  }
  if (reminderHtml === "") {
    reminderHtml = "<p>No reminders for today or tomorrow.</p>";
  }
  document.getElementById("reminderList").innerHTML = reminderHtml;

  // messages
  var messages = getData("notifications", []).filter(function (n) {
    return n.email === user.email;
  });

  var html = "";
  for (var j = messages.length - 1; j >= 0; j--) {
    html += '<div class="message-box">' + esc(messages[j].message) +
      '<br><span class="note">' + esc(messages[j].time) + "</span></div>";
  }
  if (html === "") {
    html = "<p>No messages yet.</p>";
  }
  document.getElementById("notificationList").innerHTML = html;
}

function clearNotifications() {
  var user = getCurrentUser();
  if (user === null) return;

  var others = getData("notifications", []).filter(function (n) {
    return n.email !== user.email;
  });
  saveData("notifications", others);
  renderNotifications();
  updateNav();
}


// =====================================================
// Admin dashboard
// =====================================================

function renderAdmin() {
  var user = getCurrentUser();
  if (user === null || user.role !== "admin") return;

  var appointments = getAllAppointments();
  var users = getData("users", []);
  var pets = getData("pets", []);

  var pending = 0;
  var confirmed = 0;
  var completed = 0;
  var cancelled = 0;
  for (var i = 0; i < appointments.length; i++) {
    if (appointments[i].status === "Pending") pending++;
    if (appointments[i].status === "Confirmed") confirmed++;
    if (appointments[i].status === "Completed") completed++;
    if (appointments[i].status === "Cancelled") cancelled++;
  }

  var stats = "";
  stats += '<div class="stat-box"><b>' + users.length + "</b>Users</div>";
  stats += '<div class="stat-box"><b>' + pets.length + "</b>Pets</div>";
  stats += '<div class="stat-box"><b>' + appointments.length + "</b>Appointments</div>";
  stats += '<div class="stat-box"><b>' + pending + "</b>Pending</div>";
  stats += '<div class="stat-box"><b>' + confirmed + "</b>Confirmed</div>";
  stats += '<div class="stat-box"><b>' + completed + "</b>Completed</div>";
  stats += '<div class="stat-box"><b>' + cancelled + "</b>Cancelled</div>";
  document.getElementById("adminStats").innerHTML = stats;

  // all appointments table
  var list = sortAppointments(appointments.slice());
  var html = "";
  if (list.length === 0) {
    html = "<p>No appointments have been booked yet.</p>";
  } else {
    var statuses = ["Pending", "Confirmed", "Completed", "Cancelled"];
    html = '<div class="table-wrap"><table>';
    html += "<tr><th>Owner</th><th>Pet</th><th>Provider</th><th>Service</th><th>Date</th><th>Time</th><th>Status</th><th>Change Status</th></tr>";
    for (var j = 0; j < list.length; j++) {
      var a = list[j];
      html += "<tr>";
      html += "<td>" + esc(a.ownerName) + "<br><span class='note'>" + esc(a.ownerEmail) + "</span></td>";
      html += "<td>" + esc(a.petName) + "</td>";
      html += "<td>" + esc(a.providerName) + "</td>";
      html += "<td>" + esc(a.service) + "</td>";
      html += "<td>" + esc(a.date) + "</td>";
      html += "<td>" + esc(a.time) + "</td>";
      html += '<td class="status-' + a.status + '">' + a.status + "</td>";
      html += '<td><select id="status-' + a.id + '" style="width:auto;">';
      for (var s = 0; s < statuses.length; s++) {
        var selected = statuses[s] === a.status ? " selected" : "";
        html += '<option value="' + statuses[s] + '"' + selected + ">" + statuses[s] + "</option>";
      }
      html += '</select> <button class="small-btn" onclick="updateStatus(' + a.id + ')">Update</button></td>';
      html += "</tr>";
    }
    html += "</table></div>";
  }
  document.getElementById("adminAppointments").innerHTML = html;

  // appointments per provider
  var pHtml = '<div class="table-wrap"><table><tr><th>Provider</th><th>Type</th><th>Total Bookings</th></tr>';
  for (var p = 0; p < providers.length; p++) {
    var total = 0;
    for (var k = 0; k < appointments.length; k++) {
      if (appointments[k].providerId === providers[p].id && appointments[k].status !== "Cancelled") {
        total++;
      }
    }
    pHtml += "<tr><td>" + esc(providers[p].name) + "</td><td>" + esc(providers[p].type) +
      "</td><td>" + total + "</td></tr>";
  }
  pHtml += "</table></div>";
  document.getElementById("adminProviders").innerHTML = pHtml;
}

function updateStatus(id) {
  var newStatus = document.getElementById("status-" + id).value;
  var appointments = getAllAppointments();

  for (var i = 0; i < appointments.length; i++) {
    if (appointments[i].id === id) {
      if (appointments[i].status === newStatus) {
        alert("The status is already " + newStatus + ".");
        return;
      }
      appointments[i].status = newStatus;
      addNotification(appointments[i].ownerEmail, "Your appointment for " + appointments[i].petName +
        " on " + appointments[i].date + " at " + appointments[i].time + " is now " + newStatus + ".");
    }
  }
  saveData("appointments", appointments);
  renderAdmin();
}


// =====================================================
// Start of the program
// =====================================================

function init() {
  document.getElementById("registerForm").addEventListener("submit", handleRegister);
  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document.getElementById("petForm").addEventListener("submit", handleAddPet);
  document.getElementById("bookForm").addEventListener("submit", handleBook);

  document.getElementById("typeFilter").addEventListener("change", renderServices);
  document.getElementById("bookProvider").addEventListener("change", function () {
    updateServiceOptions();
    updateTimeOptions();
  });
  document.getElementById("bookDate").addEventListener("change", updateTimeOptions);

  showSection("home");
}

init();
