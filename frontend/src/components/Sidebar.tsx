import { useEffect, useState, useRef } from "react";
import { getModels } from "../api";
import ModelFields from "./ModelFields";
import CreateModelModal from "./CreateModelModal";
import AddFieldModal from "./AddFieldModal";

interface Props {
  onSelect: (model: string) => void;
  onOpenData: (model: string) => void;
}

export default function Sidebar({ onSelect, onOpenData }: Props) {
  const [models, setModels] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showAddField, setShowAddField] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    model: string;
  } | null>(null);

  // 🔥 таймер для разделения click / double click
  const clickTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadModels = async () => {
    const res = await getModels();
    setModels(res.data);
  };

  useEffect(() => {
    loadModels();
  }, []);

  const handleClick = (model: string) => {
    if (clickTimeout.current) {
      clearTimeout(clickTimeout.current);
    }

    clickTimeout.current = setTimeout(() => {
      if (selected === model) {
        setSelected(null);
      } else {
        setSelected(model);
        onSelect(model);
      }
    }, 250);
  };

  const handleDoubleClick = (model: string) => {
    if (clickTimeout.current) {
      clearTimeout(clickTimeout.current);
    }

    onOpenData(model);
  };

  return (
    <>
      <div className="w-72 bg-slate-900 text-white flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <h2 className="text-lg font-semibold">Models</h2>
          <button
            onClick={() => setShowCreate(true)}
            className="bg-blue-600 px-3 py-1 rounded hover:bg-blue-700 text-sm"
          >
            + Add
          </button>
        </div>

        {/* Models list */}
        <ul className="flex-1 overflow-y-auto">
          {models.map((model) => (
            <li key={model}>
              <div
                onClick={() => handleClick(model)}
                onDoubleClick={() => handleDoubleClick(model)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMenu({
                    x: e.clientX,
                    y: e.clientY,
                    model,
                  });
                }}
                className={`px-4 py-2 cursor-pointer transition-colors
                  ${
                    selected === model
                      ? "bg-slate-700"
                      : "hover:bg-slate-800"
                  }`}
              >
                {model}
              </div>

              {selected === model && (
                <ModelFields
                  key={model + refreshKey}
                  modelName={model}
                />
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed bg-white text-black rounded shadow-lg py-1 z-50"
          style={{
            top: contextMenu.y,
            left: contextMenu.x,
          }}
          onMouseLeave={() => setContextMenu(null)}
        >
          <button
            className="block px-4 py-2 hover:bg-gray-100 w-full text-left"
            onClick={() => {
              setSelected(contextMenu.model);
              setShowAddField(true);
              setContextMenu(null);
            }}
          >
            Add Field
          </button>
        </div>
      )}

      {/* Create Model Modal */}
      {showCreate && (
        <CreateModelModal
          onClose={() => setShowCreate(false)}
          onCreated={loadModels}
        />
      )}

      {/* Add Field Modal */}
      {showAddField && selected && (
        <AddFieldModal
          modelName={selected}
          onClose={() => setShowAddField(false)}
          onAdded={() => {
            setRefreshKey((prev) => prev + 1);
          }}
        />
      )}
    </>
  );
}