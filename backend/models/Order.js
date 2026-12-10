import mongoose from "mongoose";

export const ORDER_STATUSES = ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
export const PAYMENT_STATUSES = ["Pending", "Paid", "Failed", "Refunded"];

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        image: String,
        price: Number,
        qty: Number,
      },
    ],
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },

    // Prices (always calculated on the server)
    itemsPrice: { type: Number, required: true },
    deliveryCharge: { type: Number, required: true },
    totalPrice: { type: Number, required: true },

    // Payment
    paymentMethod: { type: String, enum: ["COD", "UPI"], required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "Pending" },
    payment: {
      txnid: String,     // our transaction id sent to PayU
      payuId: String,    // PayU's id (mihpayid)
      mode: String,      // UPI, CC, NB ...
      error: String,
      paidAt: Date,
    },

    // Order tracking
    status: { type: String, enum: ORDER_STATUSES, default: "Pending" },
    statusHistory: [
      {
        status: String,
        note: String,
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

orderSchema.index({ "payment.txnid": 1 });

export default mongoose.model("Order", orderSchema);