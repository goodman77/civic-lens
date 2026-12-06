import { get, post } from "./client"

export type Category = { slug: string; label: string }

type CategoriesResponse = { message: string; categories: Category[] }
type CategoryResponse = { message: string; category: Category }

// Public. Includes the original six (Pothole, Streetlight, Graffiti, Unsafe intersection, Abandoned property, Other)
// plus any a staff member has added.
export const getCategories = async (): Promise<Category[]> => {
  const data = await get<CategoriesResponse>("/categories")
  return data.categories
}

// Staff only. The server refuses everyone else.
export const createCategory = async (label: string): Promise<Category> => {
  const data = await post<CategoryResponse>("/categories", { label })
  return data.category
}
