import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address"),
  phone: z.string().trim().min(6, "Contact number must be at least 6 digits").max(30),
  password: z.string().min(8, "Password must be at least 8 characters"),
  image: z.string().trim().max(500).optional().or(z.literal("")),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  image: z.string().trim().max(500).optional().or(z.literal("")),
  notes: z.array(z.string()).optional().default([]),
});

export const managerApplySchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  businessDescription: z
    .string()
    .trim()
    .min(20, "Describe your culinary specialty in at least 20 characters")
    .max(2000),
  contactNumber: z.string().trim().min(6, "Contact number is required").max(30),
  address: z.string().trim().min(5, "Business address is required").max(300),
  businessImage: z.string().trim().max(500).optional().or(z.literal("")),
});

export const managerProfileUpdateSchema = managerApplySchema.extend({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  image: z.string().trim().max(500).optional().or(z.literal("")),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(80),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(500),
  image: z.string().trim().min(1, "Image URL is required").max(500),
  activeStatus: z.boolean(),
});

export const menuItemSchema = z.object({
  name: z.string().trim().min(2, "Dish name is required").max(120),
  image: z.string().trim().max(500).optional().or(z.literal("")).default(""),
  description: z.string().trim().min(5, "Description is required").max(500),
  foodCategory: z.string().trim().min(2, "Food category is required").max(60),
  additionalInfo: z.string().trim().max(300).optional().or(z.literal("")),
});

export const packageFormSchema = z.object({
  packageName: z.string().trim().min(3, "Package name is required").max(140),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(3000),
  category: z.string().min(1, "Please select a category"),
  packageImages: z
    .array(z.string().trim().min(1, "Image URL cannot be empty"))
    .min(1, "Add at least one package image"),
  pricePerPerson: z.coerce
    .number()
    .positive("Price per person must be greater than 0"),
  minimumGuests: z.coerce
    .number()
    .int("Minimum guests must be a whole number")
    .min(1, "Minimum guests must be at least 1"),
  includedMenuItems: z
    .array(menuItemSchema)
    .min(1, "Add at least one menu item"),
  additionalInfo: z.string().trim().max(2000).optional().or(z.literal("")),
  publishedStatus: z.boolean(),
});

export const bookingFormSchema = z.object({
  eventType: z.string().trim().min(2, "Event type is required").max(100),
  eventDate: z.string().min(1, "Event date is required"),
  eventLocation: z.string().trim().min(5, "Event venue/address is required").max(300),
  guestCount: z.coerce
    .number()
    .int("Guest count must be a whole number")
    .min(1, "Guest count must be at least 1"),
  specialInstructions: z.string().trim().max(1500).optional().or(z.literal("")),
});

export const reviewFormSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  reviewText: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters about your experience")
    .max(1200),
});

export const adminCreateManagerSchema = managerApplySchema.extend({
  email: z.string().trim().email("Valid email address is required"),
  name: z.string().trim().max(100).optional().or(z.literal("")),
  password: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || v.length >= 8, {
      message: "Password must be at least 8 characters if provided",
    }),
});

export const adminCreateAdminSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
  name: z
    .string()
    .trim()
    .max(100)
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || v.length >= 2, {
      message: "Full name must be at least 2 characters if provided",
    }),
  password: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || v.length >= 8, {
      message: "Password must be at least 8 characters if provided",
    }),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().trim().email("Valid email required"),
  eventType: z.string().trim().min(2, "Event type is required"),
  message: z.string().trim().min(10, "Message must be at least 10 characters"),
});
