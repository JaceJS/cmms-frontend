# CMMS Frontend

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Tech Stack

- **Next.js 15** with App Router
- **React 19**
- **TypeScript 5** (strict mode enabled)
- **Tailwind CSS v4** (using PostCSS plugin)
- **Turbopack** for faster development and builds

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

---

## Project Architecture

This project follows a **feature-based modular architecture** with clear separation of concerns:

```
src/
├── app/                    # Next.js App Router pages
│   ├── (dashboard)/       # Dashboard route group
│   │   ├── preventive/    # Feature modules
│   │   │   └── monthly/
│   │   │       └── schedules/
│   │   │           ├── page.tsx
│   │   │           └── components/
│   │   └── settings/
│   └── layout.tsx
├── features/              # Business logic layer
│   ├── preventive/
│   │   └── monthly/
│   │       ├── api/       # API client methods
│   │       ├── hooks/     # Custom hooks
│   │       └── types/     # TypeScript interfaces
│   └── settings/
├── shared/                # Reusable components and utilities
│   ├── components/
│   │   ├── layout/       # Layout components (Navbar, Sidebar)
│   │   ├── ui/           # Generic UI (DataTable, Modal)
│   │   └── form/         # Form components (Dropdown)
│   ├── hooks/            # Shared hooks
│   ├── types/            # Shared types
│   └── utils/            # Utilities
├── lib/                   # Core utilities & API client
│   └── api/
│       ├── client.ts      # Fetch wrapper
│       └── endpoints.ts   # API endpoints
└── constants/
    └── routes.ts          # Route constants
```

### Path Aliases

The following path alias is configured in `tsconfig.json`:

- `@/*` maps to `src/*`

Example: `import Component from '@/components/Button'` resolves to `src/components/Button`

---

## Creating a New Feature Page

Follow this step-by-step guide to create a new feature following our architecture pattern.

### Step 1: Create Type Definitions

Create type definitions for your feature:

**Location:** `src/features/[domain]/[feature]/types/[feature].types.ts`

```typescript
// Example: src/features/inventory/assets/types/asset.types.ts

export interface Asset {
  id: number;
  name: string;
  category: string;
  status: "active" | "inactive" | "maintenance";
  location: string;
  createdAt: string;
}

export interface CreateAssetDto {
  name: string;
  category: string;
  status: "active" | "inactive" | "maintenance";
  location: string;
}

export interface UpdateAssetDto {
  name?: string;
  category?: string;
  status?: "active" | "inactive" | "maintenance";
  location?: string;
}

export interface AssetQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
}
```

### Step 2: Add API Endpoints

Update `src/lib/api/endpoints.ts` with your new API routes:

```typescript
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export const API_ENDPOINTS = {
  // ... existing endpoints

  inventory: {
    assets: {
      list: `${BASE_URL}/inventory/assets`,
      create: `${BASE_URL}/inventory/assets`,
      update: (id: number) => `${BASE_URL}/inventory/assets/${id}`,
      delete: (id: number) => `${BASE_URL}/inventory/assets/${id}`,
    },
  },
} as const;
```

### Step 3: Create API Client

Create API client methods:

**Location:** `src/features/[domain]/[feature]/api/[feature].api.ts`

```typescript
// Example: src/features/inventory/assets/api/asset.api.ts

import { api } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { ApiResponse } from "@/shared/types/pagination";
import {
  Asset,
  CreateAssetDto,
  UpdateAssetDto,
  AssetQueryParams,
} from "../types/asset.types";

export const assetApi = {
  getAll: (params?: AssetQueryParams) => {
    return api.get<ApiResponse<Asset[]>>(
      API_ENDPOINTS.inventory.assets.list,
      params
    );
  },

  create: (data: CreateAssetDto) => {
    return api.post<Asset>(API_ENDPOINTS.inventory.assets.create, data);
  },

  update: (id: number, data: UpdateAssetDto) => {
    return api.put<Asset>(API_ENDPOINTS.inventory.assets.update(id), data);
  },

  delete: (id: number) => {
    return api.delete<void>(API_ENDPOINTS.inventory.assets.delete(id));
  },
};
```

### Step 4: Create Custom Hooks

Create hooks for data fetching and mutations:

**Location:** `src/features/[domain]/[feature]/hooks/use[Feature].ts`

```typescript
// Example: src/features/inventory/assets/hooks/useAssets.ts

"use client";

import { useState, useCallback } from "react";
import { assetApi } from "../api/asset.api";
import { Asset, AssetQueryParams } from "../types/asset.types";

export function useAssets() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const loadAssets = useCallback(async (params?: AssetQueryParams) => {
    try {
      setLoading(true);
      setError(null);
      const response = await assetApi.getAll(params);
      setAssets(response.data || []);
    } catch (err) {
      setError(err as Error);
      console.error("Error loading assets:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createAsset = async (data: CreateAssetDto) => {
    const result = await assetApi.create(data);
    await loadAssets();
    return result;
  };

  const updateAsset = async (id: number, data: UpdateAssetDto) => {
    const result = await assetApi.update(id, data);
    await loadAssets();
    return result;
  };

  const deleteAsset = async (id: number) => {
    await assetApi.delete(id);
    await loadAssets();
  };

  return {
    assets,
    loading,
    error,
    loadAssets,
    createAsset,
    updateAsset,
    deleteAsset,
  };
}
```

### Step 5: Create Page Component

Create the main page component:

**Location:** `src/app/(dashboard)/[domain]/[feature]/page.tsx`

```typescript
// Example: src/app/(dashboard)/inventory/assets/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useAssets } from "@/features/inventory/assets/hooks/useAssets";
import { AssetTable } from "./components/AssetTable";
import { AssetForm } from "./components/AssetForm";
import { FormModal } from "@/shared/components/ui/FormModal";
import { ConfirmModal } from "@/shared/components/ui/ConfirmModal";
import type { Asset } from "@/features/inventory/assets/types/asset.types";

export default function AssetsPage() {
  const { assets, loading, loadAssets, createAsset, updateAsset, deleteAsset } =
    useAssets();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Asset | null>(null);
  const [deleteItem, setDeleteItem] = useState<Asset | null>(null);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const handleEdit = (item: Asset) => {
    setEditingItem(item);
    setIsFormOpen(true);
  };

  const handleDelete = (item: Asset) => {
    setDeleteItem(item);
  };

  const confirmDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteAsset(deleteItem.id);
      setDeleteItem(null);
    } catch (error) {
      console.error("Error deleting asset:", error);
    }
  };

  const handleSubmit = async (data: Asset) => {
    try {
      if (editingItem) {
        await updateAsset(editingItem.id, data);
      } else {
        await createAsset(data);
      }
      setIsFormOpen(false);
      setEditingItem(null);
    } catch (error) {
      console.error("Error saving asset:", error);
      throw error;
    }
  };

  return (
    <div className="mx-auto">
      {/* Header */}
      <div className="bg-linear-to-r from-primary-dark via-primary to-primary-light rounded-2xl shadow-lg p-6 mb-8">
        <h1 className="text-2xl font-bold text-white">Asset Management</h1>
      </div>

      {/* Add Button */}
      <div className="mb-4">
        <button
          onClick={() => setIsFormOpen(true)}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
        >
          Add New Asset
        </button>
      </div>

      {/* Table */}
      <AssetTable
        items={assets}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Form Modal */}
      <FormModal
        isOpen={isFormOpen}
        title={editingItem ? "Edit Asset" : "Create New Asset"}
        onClose={() => {
          setIsFormOpen(false);
          setEditingItem(null);
        }}
        size="lg"
      >
        <AssetForm
          initialData={editingItem}
          onSubmit={handleSubmit}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingItem(null);
          }}
        />
      </FormModal>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={confirmDelete}
        title="Delete Asset"
        description={`Are you sure you want to delete "${deleteItem?.name}"?`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}
```

### Step 6: Create Table Component

Create a table component to display data:

**Location:** `src/app/(dashboard)/[domain]/[feature]/components/[Feature]Table.tsx`

```typescript
// Example: src/app/(dashboard)/inventory/assets/components/AssetTable.tsx

"use client";

import { DataTable, Column } from "@/shared/components/ui/DataTable";
import { ActionButtons } from "@/shared/components/ui/ActionButtons";
import { Asset } from "@/features/inventory/assets/types/asset.types";

interface AssetTableProps {
  items: Asset[];
  loading?: boolean;
  onEdit: (item: Asset) => void;
  onDelete: (item: Asset) => void;
}

export function AssetTable({
  items,
  loading,
  onEdit,
  onDelete,
}: AssetTableProps) {
  const columns: Column<Asset>[] = [
    {
      header: "Name",
      accessor: "name",
      render: (item) => <span className="font-semibold">{item.name}</span>,
    },
    {
      header: "Category",
      accessor: "category",
    },
    {
      header: "Status",
      accessor: "status",
      render: (item) => (
        <span
          className={`px-2 py-1 rounded text-sm ${
            item.status === "active"
              ? "bg-green-100 text-green-800"
              : item.status === "maintenance"
              ? "bg-yellow-100 text-yellow-800"
              : "bg-gray-100 text-gray-800"
          }`}
        >
          {item.status}
        </span>
      ),
    },
    {
      header: "Location",
      accessor: "location",
    },
    {
      header: "Actions",
      render: (item) => (
        <ActionButtons
          onEdit={() => onEdit(item)}
          onDelete={() => onDelete(item)}
        />
      ),
    },
  ];

  return (
    <DataTable
      data={items}
      columns={columns}
      loading={loading}
      emptyMessage="No assets found."
    />
  );
}
```

### Step 7: Create Form Component

Create a form component for create/edit:

**Location:** `src/app/(dashboard)/[domain]/[feature]/components/[Feature]Form.tsx`

```typescript
// Example: src/app/(dashboard)/inventory/assets/components/AssetForm.tsx

"use client";

import { useState } from "react";
import { useFormDraft } from "@/shared/hooks/useFormDraft";
import { Asset } from "@/features/inventory/assets/types/asset.types";
import { Save, X } from "lucide-react";

interface AssetFormProps {
  initialData?: Asset | null;
  onSubmit: (data: Asset) => Promise<void>;
  onCancel: () => void;
}

export function AssetForm({ initialData, onSubmit, onCancel }: AssetFormProps) {
  const { formData, updateField } = useFormDraft<Asset>(
    undefined,
    undefined,
    initialData ?? {
      id: 0,
      name: "",
      category: "",
      status: "active",
      location: "",
      createdAt: "",
    }
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.category.trim()) newErrors.category = "Category is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Name <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
            placeholder="Enter asset name"
          />
          {errors.name && (
            <p className="text-red-600 text-sm mt-1">{errors.name}</p>
          )}
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Category <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            value={formData.category}
            onChange={(e) => updateField("category", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
          />
          {errors.category && (
            <p className="text-red-600 text-sm mt-1">{errors.category}</p>
          )}
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium mb-2">Status</label>
          <select
            value={formData.status}
            onChange={(e) =>
              updateField("status", e.target.value as Asset["status"])
            }
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>

        {/* Location */}
        <div>
          <label className="block text-sm font-medium mb-2">Location</label>
          <input
            type="text"
            value={formData.location}
            onChange={(e) => updateField("location", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50"
        >
          <X className="w-5 h-5" />
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark disabled:bg-gray-400"
        >
          <Save className="w-5 h-5" />
          {submitting ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}
```

### Step 8: Update Route Constants (Optional)

Add your route to `src/constants/routes.ts`:

```typescript
export const ROUTES = {
  // ... existing routes
  inventoryAssets: "/inventory/assets",
};
```

---

## Key Architectural Principles

1. **Type Safety First** - Define TypeScript interfaces before implementing API/hooks
2. **API Layer Isolation** - All HTTP calls go through feature-specific API files
3. **Custom Hooks for Logic** - Separate data fetching and business logic from UI components
4. **Component Composition** - Break down pages into smaller, reusable components
5. **Shared Components** - Use `DataTable`, `FormModal`, `ConfirmModal` for consistency
6. **Error Handling** - Always use try-catch in async handlers and show error states in UI
7. **Loading States** - Display loading spinners and disable buttons during operations

---

## Available Shared Components

### UI Components

- `DataTable` - Reusable table with sorting and pagination
- `FormModal` - Modal wrapper for forms
- `ConfirmModal` - Confirmation dialogs
- `ActionButtons` - Edit/Delete button pair

### Form Components

- `LineDropdown` - Dropdown for selecting lines (filterable by subAreaId)

### Layout Components

- `AppLayout` - Main dashboard layout with Navbar and Sidebar
- `Navbar` - Top navigation bar
- `Sidebar` - Collapsible side navigation menu
- `BreadCrumb` - Breadcrumb navigation

### Hooks

- `useFormDraft` - Form state management with change tracking
- `useDebounce` - Debounce input values for search
- `useSidebar` - Sidebar state management

---

## API Client Usage

The API client (`src/lib/api/client.ts`) provides a consistent interface for HTTP requests:

```typescript
import { api } from "@/lib/api/client";

// GET with query parameters
api.get<Response>("/endpoint", { page: 1, limit: 10, search: "query" });

// POST with body
api.post<Response>("/endpoint", { name: "value" });

// PUT with body
api.put<Response>("/endpoint/123", { name: "updated" });

// DELETE
api.delete<Response>("/endpoint/123");
```

Query parameters are automatically serialized:

- Arrays: `[1, 2, 3]` → `"1,2,3"`
- Booleans: `true` → `"1"`, `false` → `"0"`
- Null/undefined values are filtered out

---

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
