const Product = require("../models/Product");
const Category = require("../models/Category");
const mongoose = require("mongoose");
const ProductError = require("../exceptions/ProductError");

const calculateDiscountPercentage = (mrpPrice, sellingPrice) => {
  if (mrpPrice <= 0) {
    throw new Error("MRP must be greater than zero");
  }
  const discount = mrpPrice - sellingPrice;
  return Math.round((discount / mrpPrice) * 100);
};

class ProductService {
  async createProduct(req, seller) {
    try {
      const discountPercentage = calculateDiscountPercentage(
        req.mrpPrice,
        req.sellingPrice
      );

      const category1 = await this.createOrGetCategory(req.category, 1);
      const category2 = await this.createOrGetCategory(
        req.category2,
        2,
        category1._id
      );
      const category3 = await this.createOrGetCategory(
        req.category3,
        3,
        category2._id
      );

      const product = new Product({
        seller: seller._id,
        category: category3._id,
        title: req.title,
        color: req.color,
        brand: req.brand,
        description: req.description,
        discountPercent: discountPercentage,
        sellingPrice: req.sellingPrice,
        images: req.images,
        mrpPrice: req.mrpPrice,
        quantity: req.quantity || 0,
        sizes: req.sizes,
        createdAt: new Date(),
      });

      return await product.save();
    } catch (error) {
      console.log("====== ", error.message);
      throw new ProductError(error.message);
    }
  }

  async createOrGetCategory(categoryId, level, parentId = null) {
    let category = await Category.findOne({ categoryId });
    if (!category) {
      category = new Category({
        categoryId,
        level,
        parentCategory: parentId,
      });
      await category.save();
    }
    return category;
  }

  async deleteProduct(productId) {
    try {
      const product = await this.findProductById(productId);
      await Product.findByIdAndDelete(product._id);
    } catch (error) {
      throw new ProductError(error.message);
    }
  }

  async updateProduct(productId, updatedProductData) {
    try {
      const product = await Product.findByIdAndUpdate(
        productId,
        { $set: updatedProductData },
        { new: true }
      );
      if (!product) throw new ProductError("Product not found");
      return product;
    } catch (error) {
      throw new ProductError(error.message);
    }
  }

  async findProductById(productId) {
    // console.log("productId: " + productId);

    try {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new ProductError("Invalid product ID...");
      }
      const product = await Product.findById(productId).populate("seller");
      if (!product) throw new ProductError("Product not found");
      return product;
    } catch (error) {
      throw new ProductError(error.message);
    }
  }

  async searchProduct(query) {
    return await Product.find({ title: new RegExp(query, "i") });
  }

  async getCategoryAndDescendants(category) {
    const categoryIds = [category._id];
    const queue = [category._id];

    while (queue.length > 0) {
      const parentId = queue.shift();
      const children = await Category.find({ parentCategory: parentId });
      for (const child of children) {
        categoryIds.push(child._id);
        queue.push(child._id);
      }
    }

    return categoryIds;
  }

  normalizeFilterValue(value) {
    if (!value || typeof value !== "string") return "";
    return value
      .trim()
      .toLowerCase()
      .replace(/[-_\s]+/g, "[_\\s-]+");
  }

  async getAllProducts(req) {
    const filterQuery = {};
    const minPrice =
      typeof req.minPrice !== "undefined" && req.minPrice !== null
        ? Number(req.minPrice)
        : undefined;
    const maxPrice =
      typeof req.maxPrice !== "undefined" && req.maxPrice !== null
        ? Number(req.maxPrice)
        : undefined;
    const minDiscount =
      typeof req.minDiscount !== "undefined" && req.minDiscount !== null
        ? Number(req.minDiscount)
        : undefined;
    const pageNumber = Number(req.pageNumber) || 0;
    const pageSize = Number(req.pageSize) || 10;

    if (req.category) {
      const category = await Category.findOne({ categoryId: req.category });
      if (!category) {
        return {
          content: [],
          totalPages: 0,
          totalElements: 0,
        };
      }

      const categoryIds = await this.getCategoryAndDescendants(category);
      filterQuery.category = { $in: categoryIds };
    }

    if (req.color) {
      const normalizedColor = this.normalizeFilterValue(req.color);
      filterQuery.color = new RegExp(`^${normalizedColor}$`, "i");
    }
    if (req.brand) {
      const normalizedBrand = this.normalizeFilterValue(req.brand);
      filterQuery.brand = new RegExp(`^${normalizedBrand}$`, "i");
    }
    if (req.size) {
      filterQuery.size = req.size;
    }

    if (minPrice !== undefined) {
      filterQuery.sellingPrice = { $gte: minPrice };
    }
    if (maxPrice !== undefined) {
      filterQuery.sellingPrice = {
        ...filterQuery.sellingPrice,
        $lte: maxPrice,
      };
    }
    if (minDiscount !== undefined) {
      filterQuery.discountPercent = { $gte: minDiscount };
    }
    if (req.stock) {
      filterQuery.stock = req.stock;
    }

    let sortQuery = {};
    if (req.sort === "price_low") {
      sortQuery.sellingPrice = 1;
    } else if (req.sort === "price_high") {
      sortQuery.sellingPrice = -1;
    }

    const products = await Product.find(filterQuery)
      .sort(sortQuery)
      .skip(pageNumber * pageSize)
      .limit(pageSize);

    const totalElements = await Product.countDocuments(filterQuery);
    const totalPages = Math.ceil(totalElements / pageSize);

    return {
      content: products,
      totalPages,
      totalElements,
    };
  }

  async recentlyAddedProduct() {
    return await Product.find().sort({ createdAt: -1 }).limit(10);
  }

  async getProductBySellerId(sellerId) {
    return await Product.find({ seller: sellerId });
  }
}

module.exports = new ProductService();
