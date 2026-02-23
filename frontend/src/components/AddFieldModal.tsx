import { useEffect, useState } from "react";
import { addProperty, getModels } from "../api";

interface Props {
  modelName: string;
  onClose: () => void;
  onAdded: () => void;
}

export default function AddFieldModal({
  modelName,
  onClose,
  onAdded,
}: Props) {
  const [name, setName] = useState("");
  const [type, setType] = useState("string");
  const [required, setRequired] = useState(false);

  const [models, setModels] = useState<string[]>([]);
  const [targetModel, setTargetModel] = useState("");

  useEffect(() => {
    const loadModels = async () => {
      const res = await getModels();

      // исключаем текущую модель
      const filtered = res.data.filter((m: string) => m !== modelName);
      setModels(filtered);
    };

    loadModels();
  }, [modelName]);

  const handleAdd = async () => {
    if (!name.trim()) return;
    if (type === "reference" && !targetModel) return;

    await addProperty(
      modelName,
      name, // всегда имя из input
      type,
      required,
      type === "reference" ? targetModel : undefined
    );

    onAdded();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center">
      <div className="bg-white p-6 rounded-xl w-96 shadow-lg">
        <h2 className="text-lg font-semibold mb-4">
          Add Field to {modelName}
        </h2>

        {/* Field name */}
        <input
          className="w-full border rounded px-3 py-2 mb-3"
          placeholder="Field name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        {/* Field type */}
        <select
          className="w-full border rounded px-3 py-2 mb-3"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setTargetModel("");
          }}
        >
          <option value="string">string</option>
          <option value="int">int</option>
          <option value="decimal">decimal</option>
          <option value="bool">bool</option>
          <option value="datetime">DateTime</option>
          <option value="reference">Reference</option>
        </select>

        {/* Reference target selector */}
        {type === "reference" && (
          <select
            className="w-full border rounded px-3 py-2 mb-3"
            value={targetModel}
            onChange={(e) => setTargetModel(e.target.value)}
          >
            <option value="">Select target model</option>
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        )}

        {/* Required */}
        <label className="flex items-center gap-2 mb-4">
          <input
            type="checkbox"
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
          />
          Required
        </label>

        {/* Buttons */}
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded border hover:bg-gray-100"
          >
            Cancel
          </button>

          <button
            onClick={handleAdd}
            disabled={
              !name.trim() ||
              (type === "reference" && !targetModel)
            }
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}