import { useState } from "react";
import { createModel } from "../api";

interface Props {
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateModelModal({
  onClose,
  onCreated,
}: Props) {
  const [name, setName] = useState("");

  const handleCreate = async () => {
    if (!name.trim()) return;

    await createModel(name.trim());
    onCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center">
      <div className="bg-white p-6 rounded-xl w-96">
        <h2 className="text-lg font-semibold mb-4">
          Create Model
        </h2>

        <input
          className="w-full border rounded px-3 py-2 mb-4"
          placeholder="Model name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <div className="flex justify-end gap-2">
          <button onClick={onClose}>Cancel</button>
          <button
            onClick={handleCreate}
            className="bg-blue-600 text-white px-4 py-2 rounded"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}