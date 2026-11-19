const { body } = require("express-validator");

exports.orderCreateValidation = [
  body("items").isArray().withMessage("Items must be an array"),
  body("shippingAddress.name").notEmpty().withMessage("Recipient name is required"),
  body("shippingAddress.phone").notEmpty().withMessage("Phone number is required"),
  body("shippingAddress.city")
    .notEmpty()
    .custom((val) => {
      const city = String(val || "").toLowerCase().trim();
      if (!city.includes("pachor")) {
        throw new Error("Our delivery services are currently active exclusively in Pachore (PIN: 465683).");
      }
      return true;
    }),
  body("shippingAddress.pincode")
    .notEmpty()
    .custom((val) => {
      const pin = String(val || "").trim();
      if (pin !== "465683") {
        throw new Error("Delivery is currently available only for PIN code 465683 (Pachore).");
      }
      return true;
    }),
];
