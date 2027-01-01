/*
MIT License

Copyright (c) 2027 jmfrohs & lBader44

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

const MAX_ITEMS = 10000;
const MAX_DELETIONS = 20000;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateItems(value) {
  if (!Array.isArray(value) || value.length > MAX_ITEMS) return false;
  return value.every(
    (item) =>
      isRecord(item) &&
      ((typeof item.id === "string" && item.id.length > 0) ||
        (typeof item.id === "number" && Number.isFinite(item.id))) &&
      String(item.id).length <= 200,
  );
}

function validateDeletions(value) {
  if (!Array.isArray(value) || value.length > MAX_DELETIONS) return false;
  return value.every(
    (item) =>
      isRecord(item) &&
      typeof item.id === "string" &&
      item.id.length > 0 &&
      item.id.length <= 200 &&
      Number.isFinite(Date.parse(item.deletedAt)),
  );
}

function recordTime(record) {
  return Date.parse(record.updatedAt || record.createdAt || "") || 0;
}

function mergeCategoryData(existingItems, existingDeletions, items, deletions) {
  const mergedDeletions = new Map(
    (existingDeletions || []).map((item) => [item.id, item]),
  );
  for (const deletion of deletions) {
    const current = mergedDeletions.get(deletion.id);
    if (
      !current ||
      Date.parse(deletion.deletedAt) >= Date.parse(current.deletedAt)
    ) {
      mergedDeletions.set(deletion.id, deletion);
    }
  }

  const mergedItems = new Map(
    (existingItems || []).map((item) => [item.id, item]),
  );
  for (const item of items) {
    const current = mergedItems.get(item.id);
    if (!current || recordTime(item) >= recordTime(current)) {
      mergedItems.set(item.id, item);
    }
  }

  const deleted = [...mergedDeletions.values()];
  const deletionTimes = new Map(
    deleted.map((item) => [item.id, Date.parse(item.deletedAt)]),
  );
  const merged = [...mergedItems.values()].filter((item) => {
    const deletedAt = deletionTimes.get(item.id);
    return deletedAt === undefined || deletedAt < recordTime(item);
  });

  return {
    items: merged,
    deleted: deleted.filter((item) =>
      mergedItems.has(item.id)
        ? Date.parse(item.deletedAt) >= recordTime(mergedItems.get(item.id))
        : true,
    ),
  };
}

module.exports = {
  mergeCategoryData,
  validateDeletions,
  validateItems,
};
