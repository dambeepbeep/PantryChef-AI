import { afterAll, describe, expect, it } from "vitest";

process.env.DATABASE_URL = "file:./prisma/dev.db";

import { prisma } from "@/lib/db";

async function createUser() {
  return prisma.user.create({
    data: {
      email: `cook-${crypto.randomUUID()}@example.com`,
      passwordHash: "hashed-password",
      displayName: "Test Cook"
    }
  });
}

describe("PantryChef database schema", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("rejects a duplicate normalized pantry name for the same user", async () => {
    const user = await createUser();

    await prisma.pantryItem.create({
      data: { userId: user.id, name: "Onion", normalizedName: "onion" }
    });

    await expect(
      prisma.pantryItem.create({
        data: { userId: user.id, name: " onion ", normalizedName: "onion" }
      })
    ).rejects.toThrow();
  });

  it("cascades user deletion to pantry and recipe dependents", async () => {
    const user = await createUser();
    const recipe = await prisma.recipe.create({
      data: {
        userId: user.id,
        mode: "standard",
        language: "en",
        title: "Test Soup",
        story: "A test recipe.",
        diet: "none",
        allergies: "",
        constraints: "",
        servings: 2,
        difficulty: "easy",
        cookMinutes: 15,
        caloriesPerServing: 200,
        chefTips: "Taste before serving.",
        ingredients: { create: { name: "Onion", quantity: "1", isFromUser: true } },
        steps: { create: { stepNumber: 1, instruction: "Cook the onion." } }
      }
    });

    await prisma.pantryItem.create({
      data: { userId: user.id, name: "Onion", normalizedName: "onion" }
    });
    await prisma.favourite.create({ data: { userId: user.id, recipeId: recipe.id } });
    await prisma.user.delete({ where: { id: user.id } });

    await expect(prisma.recipe.count({ where: { id: recipe.id } })).resolves.toBe(0);
    await expect(prisma.pantryItem.count({ where: { userId: user.id } })).resolves.toBe(0);
    await expect(prisma.recipeIngredient.count({ where: { recipeId: recipe.id } })).resolves.toBe(0);
    await expect(prisma.recipeStep.count({ where: { recipeId: recipe.id } })).resolves.toBe(0);
    await expect(prisma.favourite.count({ where: { userId: user.id, recipeId: recipe.id } })).resolves.toBe(0);
  });

  it("rejects duplicate ordered steps and favourites", async () => {
    const user = await createUser();
    const recipe = await prisma.recipe.create({
      data: {
        userId: user.id,
        mode: "standard",
        language: "en",
        title: "Test Rice",
        story: "A test recipe.",
        diet: "none",
        allergies: "",
        constraints: "",
        servings: 2,
        difficulty: "easy",
        cookMinutes: 15,
        caloriesPerServing: 200,
        chefTips: "Fluff before serving.",
        steps: { create: { stepNumber: 1, instruction: "Cook the rice." } }
      }
    });

    await expect(
      prisma.recipeStep.create({
        data: { recipeId: recipe.id, stepNumber: 1, instruction: "Serve the rice." }
      })
    ).rejects.toThrow();

    await prisma.favourite.create({ data: { userId: user.id, recipeId: recipe.id } });
    await expect(
      prisma.favourite.create({ data: { userId: user.id, recipeId: recipe.id } })
    ).rejects.toThrow();
  });
});
