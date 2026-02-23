import { useEffect, useState } from "react";
import {
  getModelData,
  getLookup,
  deleteRecord,
} from "../api";
import CreateRecordModal from "./CreateRecordModal";
import EditRecordModal from "./EditRecordModal";

interface Props {
  modelName: string;
}

export default function DataTable({ modelName }: Props) {
  const [data, setData] = useState<any[]>([]);
  const [lookups, setLookups] = useState<
    Record<string, Record<string, string>>
  >({});
  const [loading, setLoading] = useState(false);

  const [showCreateModal, setShowCreateModal] =
    useState(false);

  const [selectedRow, setSelectedRow] =
    useState<any | null>(null);

  const [showConfirmDelete, setShowConfirmDelete] =
    useState(false);

  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    loadData();
    setSelectedRow(null);
  }, [modelName]);

  const loadData = async () => {
    setLoading(true);
    setLookups({});

    try {
      const res = await getModelData(modelName);
      const records = res.data ?? [];
      setData(records);

      if (!records.length) return;

      const allColumns = Object.keys(records[0]);

      const foreignKeyColumns = allColumns.filter(
        (col) =>
          col.toLowerCase().endsWith("id") &&
          col.toLowerCase() !== "id"
      );

      for (const fk of foreignKeyColumns) {
        const targetModel = fk.slice(0, -2);

        try {
          const lookupRes = await getLookup(targetModel);

          const map: Record<string, string> = {};
          lookupRes.data.forEach((item: any) => {
            const id = item.id ?? item.Id;
            const display =
              item.display ?? item.Display ?? id;
            map[id] = display;
          });

          setLookups((prev) => ({
            ...prev,
            [fk]: map,
          }));
        } catch (err) {
          console.error(
            `Lookup failed for ${targetModel}`,
            err
          );
        }
      }
    } catch (err) {
      console.error("Failed to load data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedRow) return;

    const id = selectedRow.id ?? selectedRow.Id;

    try {
      await deleteRecord(modelName, id);
      setShowConfirmDelete(false);
      setSelectedRow(null);
      loadData();
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  // ⭐ Toggle selection (повторный клик снимает выделение)
  const toggleRowSelection = (row: any) => {
    const currentId =
      selectedRow?.id ?? selectedRow?.Id;
    const clickedId = row.id ?? row.Id;

    if (currentId === clickedId) {
      setSelectedRow(null);
    } else {
      setSelectedRow(row);
    }
  };

  if (loading)
    return <div className="p-6 text-gray-500">Loading...</div>;

  const allColumns = data.length
    ? Object.keys(data[0])
    : [];

  const foreignKeyColumns = allColumns.filter(
    (col) =>
      col.toLowerCase().endsWith("id") &&
      col.toLowerCase() !== "id"
  );

  const visibleColumns = allColumns.filter((col) => {
    const lower = col.toLowerCase();

    if (lower === "id") return false;
    if (lower.endsWith("id")) return false;

    if (
      foreignKeyColumns.some(
        (fk) => fk.toLowerCase() === lower + "id"
      )
    )
      return false;

    return true;
  });

  const formatValue = (value: any) => {
    if (value === null || value === undefined) return "";

    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }

    if (
      typeof value === "string" &&
      !isNaN(Date.parse(value))
    ) {
      return new Date(value).toLocaleString();
    }

    return String(value);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold">
          {modelName} Records
        </h2>

        <div className="flex gap-3">
          {/* Edit/Delete слева */}
          {selectedRow && (
            <>
              <button
                onClick={() => setShowEditModal(true)}
                className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition"
              >
                Edit
              </button>

              <button
                onClick={() => setShowConfirmDelete(true)}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
              >
                Delete
              </button>
            </>
          )}

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
          >
            + Add Record
          </button>
        </div>
      </div>

      {!data.length ? (
        <div className="p-6 text-gray-400">
          No records found.
        </div>
      ) : (
        <div className="overflow-auto bg-white rounded shadow">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-200">
              <tr>
                {visibleColumns.map((col) => (
                  <th
                    key={col}
                    className="px-4 py-2 text-left border-b"
                  >
                    {col}
                  </th>
                ))}

                {foreignKeyColumns.map((fk) => (
                  <th
                    key={fk}
                    className="px-4 py-2 text-left border-b"
                  >
                    {fk.slice(0, -2)}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {data.map((row) => {
                const rowId =
                  row.id ??
                  row.Id ??
                  JSON.stringify(row);

                const isSelected =
                  selectedRow &&
                  (selectedRow.id ?? selectedRow.Id) ===
                    (row.id ?? row.Id);

                return (
                  <tr
                    key={rowId}
                    onClick={() =>
                      toggleRowSelection(row)
                    }
                    className={`cursor-pointer transition ${
                      isSelected
                        ? "bg-blue-100"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    {visibleColumns.map((col) => (
                      <td
                        key={col}
                        className="px-4 py-2 border-b"
                      >
                        {formatValue(row[col])}
                      </td>
                    ))}

                    {foreignKeyColumns.map((fk) => (
                      <td
                        key={fk}
                        className="px-4 py-2 border-b"
                      >
                        {lookups[fk]?.[
                          row[fk]
                        ] ?? ""}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {showConfirmDelete && selectedRow && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-96 p-6">
            <h3 className="text-lg font-semibold mb-4">
              Confirm deletion
            </h3>

            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this record?
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() =>
                  setShowConfirmDelete(false)
                }
                className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 transition"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <CreateRecordModal
          modelName={modelName}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            loadData();
          }}
        />
      )}

      {showEditModal && selectedRow && (
        <EditRecordModal
          modelName={modelName}
          record={selectedRow}
          onClose={() => setShowEditModal(false)}
          onUpdated={() => {
            setShowEditModal(false);
            setSelectedRow(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}