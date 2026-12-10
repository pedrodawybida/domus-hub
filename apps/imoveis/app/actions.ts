"use server";

import { revalidatePath } from "next/cache";
import prisma from "../lib/prisma";

import { setTempOverride, clearTempOverrides, hasTempOverrides } from "../lib/tempStore";

export async function createFolder(name: string, clientName?: string, notes?: string) {
  try {
    const folder = await prisma.clientFolder.create({
      data: {
        name,
        clientName,
        notes,
      },
    });
    revalidatePath("/folders");
    return { success: true, folder };
  } catch (error) {
    console.error("Error creating folder:", error);
    return { success: false, error: "Failed to create folder" };
  }
}

export async function getFolders() {
  try {
    const folders = await prisma.clientFolder.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { properties: true }
        }
      }
    });
    return { success: true, folders };
  } catch (error) {
    console.error("Error fetching folders:", error);
    return { success: false, folders: [] };
  }
}

export async function addPropertyToFolder(folderId: string, propertyId: string) {
  try {
    const count = await prisma.clientFolderProperty.count({
      where: { clientFolderId: folderId }
    });

    const relation = await prisma.clientFolderProperty.create({
      data: {
        clientFolderId: folderId,
        propertyId,
        order: count,
      },
    });
    revalidatePath("/folders");
    revalidatePath(`/folders/${folderId}`);
    return { success: true, relation };
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return { success: false, error: "Imóvel já está na pasta." };
    }
    console.error("Error adding property to folder:", error);
    return { success: false, error: "Failed to add property" };
  }
}

export async function reorderFolderProperties(folderId: string, propertyIds: string[]) {
  try {
    await prisma.$transaction(
      propertyIds.map((propertyId, index) =>
        prisma.clientFolderProperty.update({
          where: {
            clientFolderId_propertyId: {
              clientFolderId: folderId,
              propertyId,
            },
          },
          data: {
            order: index,
          },
        })
      )
    );

    revalidatePath(`/folders/${folderId}`);
    revalidatePath("/folders");
    return { success: true };
  } catch (error) {
    console.error("Error reordering folder properties:", error);
    return { success: false, error: "Falha ao salvar a nova ordem." };
  }
}

export async function removePropertyFromFolder(folderId: string, propertyId: string) {
  try {
    await prisma.clientFolderProperty.delete({
      where: {
        clientFolderId_propertyId: {
          clientFolderId: folderId,
          propertyId,
        },
      },
    });
    revalidatePath("/folders");
    revalidatePath(`/folders/${folderId}`);
    return { success: true };
  } catch (error) {
    console.error("Error removing property from folder:", error);
    return { success: false, error: "Failed to remove property" };
  }
}

export async function updateFolder(folderId: string, data: { name: string; clientName?: string }) {
  try {
    const trimmedName = data.name?.trim();
    if (!trimmedName) {
      return { success: false, error: "O nome da pasta não pode ser vazio." };
    }

    const folder = await prisma.clientFolder.update({
      where: { id: folderId },
      data: {
        name: trimmedName,
        clientName: data.clientName?.trim() || null,
      },
    });

    revalidatePath("/folders");
    revalidatePath(`/folders/${folderId}`);
    return { success: true, folder };
  } catch (error) {
    console.error("Error updating folder:", error);
    return { success: false, error: "Falha ao atualizar pasta." };
  }
}

export async function deleteFolder(folderId: string) {
  try {
    await prisma.clientFolder.delete({
      where: { id: folderId },
    });

    revalidatePath("/folders");
    return { success: true };
  } catch (error) {
    console.error("Error deleting folder:", error);
    return { success: false, error: "Falha ao excluir pasta." };
  }
}

export async function duplicateFolder(folderId: string) {
  try {
    const original = await prisma.clientFolder.findUnique({
      where: { id: folderId },
      include: {
        properties: {
          orderBy: [
            { order: 'asc' },
            { addedAt: 'desc' }
          ]
        },
      },
    });

    if (!original) {
      return { success: false, error: "Pasta não encontrada." };
    }

    const newFolder = await prisma.clientFolder.create({
      data: {
        name: `${original.name} (Cópia)`,
        clientName: original.clientName,
        notes: original.notes,
        properties: {
          create: original.properties.map((p, idx) => ({
            propertyId: p.propertyId,
            order: p.order ?? idx,
          })),
        },
      },
    });

    revalidatePath("/folders");
    return { success: true, folder: newFolder };
  } catch (error) {
    console.error("Error duplicating folder:", error);
    return { success: false, error: "Falha ao duplicar pasta." };
  }
}

export async function updatePropertyTemp(id: string, data: Record<string, unknown>) {
  try {
    setTempOverride(id, data);
    revalidatePath("/");
    revalidatePath(`/imovel/${id}`);
    revalidatePath("/folders");
    return { success: true };
  } catch (error) {
    console.error("Error updating temp property:", error);
    return { success: false, error: "Failed to update property in memory" };
  }
}

export async function resetAllTempProperties() {
  try {
    clearTempOverrides();
    revalidatePath("/");
    revalidatePath("/folders");
    return { success: true };
  } catch (error) {
    console.error("Error resetting temp properties:", error);
    return { success: false, error: "Failed to reset temp properties" };
  }
}

export async function checkHasTempOverrides() {
  return hasTempOverrides();
}
