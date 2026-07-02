export {
  OrganizationType,
  TransactionType,
  UserRole,
  type Category,
  type InventoryTransaction,
  type Organization,
  type Product,
  type StorageLocation,
  type Supplier,
  type UserProfile,
} from "@prisma/client";

export type {
  CreateCategoryInput,
  CreateInventoryTransactionInput,
  CreateOrganizationInput,
  CreateProductInput,
  CreateStorageLocationInput,
  CreateSupplierInput,
  CreateUserProfileInput,
} from "@/lib/validations/database";
