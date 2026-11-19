const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"]
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true
    },
    phone: {
        type: String,
    },
    password: {
        type: String,
        required: [true, "Password is required"]
    },
    role: {
        type: String,
        enum: ['customer', 'retailer','admin' ],
        default: 'customer'
    },
    retailerRequestStatus: {
        type: String,
        enum: ['none', 'pending', 'rejected'],
        default: 'none'
    },
    retailerDetails: {
        shopName: { type: String },
        ownerName: { type: String },
        phone: { type: String },
        shopAddress: { type: String },
        businessProof: { type: String }
    },
    retailerRequestedAt: { type: Date },
    retailerReviewedAt: { type: Date },
    retailerRequestCooldown: { type: Date, default: null },
    profilePhoto: { type: String },
    isBlocked: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0 },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    savedAddresses: [
        {
            name: String,
            phone: String,
            addressLine: String,
            city: String,
            state: String,
            pincode: String,
            default: { type: Boolean, default: false }
        }
    ],
    cart: [
        {
            product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
            qty: { type: Number, required: true, min: 1 }
        }
    ],
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    loginOtp: { type: String },
    loginOtpExpires: { type: Date },
    loginOtpAttempts: { type: Number, default: 0 },
}, { timestamps: true });

userSchema.pre('save',async function (next){
    if(!this.isModified('password')){
        return next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password,salt);
    next();
})

userSchema.methods.matchPassword= async function (enterPassword){
    return await bcrypt.compare(enterPassword,this.password)
}

// Cascade delete user-related documents upon deletion
userSchema.pre('deleteOne', { document: true, query: false }, async function (next) {
    try {
        const userId = this._id;
        const Order = mongoose.model('Order');
        const Review = mongoose.model('Review');
        const Transaction = mongoose.model('Transaction');

        // 1. Find all orders of this user
        const userOrders = await Order.find({ user: userId }).select('_id');
        const orderIds = userOrders.map(o => o._id);

        // 2. Cascade delete transactions of those orders
        if (orderIds.length > 0) {
            await Transaction.deleteMany({ order: { $in: orderIds } });
        }

        // 3. Cascade delete all orders of this user
        await Order.deleteMany({ user: userId });

        // 4. Cascade delete all reviews written by this user
        await Review.deleteMany({ user: userId });

        next();
    } catch (err) {
        next(err);
    }
});

userSchema.pre('findOneAndDelete', async function (next) {
    try {
        const query = this.getQuery();
        const user = await this.model.findOne(query).select('_id');
        if (user) {
            const Order = mongoose.model('Order');
            const Review = mongoose.model('Review');
            const Transaction = mongoose.model('Transaction');

            const userOrders = await Order.find({ user: user._id }).select('_id');
            const orderIds = userOrders.map(o => o._id);
            if (orderIds.length > 0) {
                await Transaction.deleteMany({ order: { $in: orderIds } });
            }
            await Order.deleteMany({ user: user._id });
            await Review.deleteMany({ user: user._id });
        }
        next();
    } catch (err) {
        next(err);
    }
});

// Indexes for better query performance
userSchema.index({ 'cart.product': 1 });
userSchema.index({ favorites: 1 });

const User = mongoose.model('User', userSchema);

module.exports = User;
