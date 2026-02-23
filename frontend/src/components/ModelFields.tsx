import { useEffect, useState } from "react";
import { getModelMetadata, type PropertyMetadata } from "../api";

interface Props {
  modelName: string;
}

export default function ModelFields({ modelName }: Props) {
  const [properties, setProperties] = useState<PropertyMetadata[]>([]);

  useEffect(() => {
    const load = async () => {
      const res = await getModelMetadata(modelName);
      setProperties(res.data.properties);
    };

    load();
  }, [modelName]);

  return (
    <div className="bg-slate-800 px-4 py-2 border-t border-slate-700">
      <ul className="space-y-1">
        {properties.map((prop) => {
          const isPrimaryKey = prop.name === "Id";

          return (
            <li
              key={prop.name}
              className="flex justify-between text-sm"
            >
              <span
                className={
                  isPrimaryKey
                    ? "text-yellow-400 font-semibold"
                    : "text-slate-200"
                }
              >
                {prop.name}
              </span>

              <span className="text-slate-400">
                {prop.isReference ? (
                  <span className="text-purple-400">
                    Ref → {prop.referenceTarget}
                  </span>
                ) : (
                  prop.type
                )}

                {prop.isNullable && " ?"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}