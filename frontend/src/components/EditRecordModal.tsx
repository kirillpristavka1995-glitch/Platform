import { useEffect, useState } from "react";
import {
  getModelMetadata,
  updateRecord,
  getLookup,
  type PropertyMetadata,
} from "../api";

interface Props {
  modelName: string;
  record: any;
  onClose: () => void;
  onUpdated: () => void;
}

export default function EditRecordModal({
  modelName,
  record,
  onClose,
  onUpdated,
}: Props) {
  const [fields, setFields] = useState<PropertyMetadata[]>([]);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [lookups, setLookups] = useState<Record<string, any[]>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  // ==========================
  // LOAD METADATA + PREFILL
  // ==========================

  useEffect(() => {
    const loadMetadata = async () => {
      const res = await getModelMetadata(modelName);

      const filtered = res.data.properties.filter(
        (p: any) => p.name.toLowerCase() !== "id"
      );

      setFields(filtered);

      const initial: Record<string, any> = {};

      filtered.forEach((f: any) => {
        const existingValue =
          record[f.name] ?? record[f.name.charAt(0).toLowerCase() + f.name.slice(1)];

        if (f.type.toLowerCase() === "datetime" && existingValue) {
          initial[f.name] = new Date(existingValue)
            .toISOString()
            .slice(0, 16);
        } else if (f.type.toLowerCase() === "bool") {
          initial[f.name] = existingValue ?? false;
        } else {
          initial[f.name] = existingValue ?? "";
        }
      });

      setFormData(initial);

      for (const field of filtered) {
        if (field.isReference && field.referenceTarget) {
          const lookupRes = await getLookup(
            field.referenceTarget
          );

          setLookups((prev) => ({
            ...prev,
            [field.name]: lookupRes.data,
          }));
        }
      }
    };

    loadMetadata();
  }, [modelName, record]);

  // ==========================
  // VALIDATION
  // ==========================

  const getValidationErrors = () => {
    const newErrors: Record<string, string> = {};

    for (const field of fields) {
      const value = formData[field.name];
      const type = field.type.toLowerCase();
      const isRequired = !field.isNullable;

      if (
        isRequired &&
        type !== "bool" &&
        (value === "" || value === null || value === undefined)
      ) {
        newErrors[field.name] = "This field is required";
        continue;
      }

      if (value !== "" && value !== null && value !== undefined) {
        if (type === "int" && !Number.isInteger(Number(value))) {
          newErrors[field.name] = "Must be an integer";
        }

        if (type === "decimal" && isNaN(Number(value))) {
          newErrors[field.name] = "Must be a number";
        }

        if (type === "datetime" && isNaN(Date.parse(value))) {
          newErrors[field.name] = "Invalid date";
        }
      }
    }

    return newErrors;
  };

  useEffect(() => {
    if (!isSubmitted) return;
    setErrors(getValidationErrors());
  }, [formData, fields, isSubmitted]);

  // ==========================
  // HANDLERS
  // ==========================

  const handleChange = (name: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    setIsSubmitted(true);

    const validationErrors = getValidationErrors();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    const rawId = record.id ?? record.Id;
    const id = String(rawId); // ⭐ важно

    await updateRecord(modelName, id, formData);
    onUpdated();
  };

  // ==========================
  // HELPERS
  // ==========================

  const formatLabel = (name: string) => {
    if (name.toLowerCase().endsWith("id")) {
      return name.slice(0, -2);
    }
    return name;
  };

  const renderInput = (field: PropertyMetadata) => {
    const hasError = !!errors[field.name];

    const commonClass = `w-full border rounded px-3 py-2 ${
      hasError ? "border-red-500" : "border-gray-300"
    }`;

    if (field.isReference && field.referenceTarget) {
      const options = lookups[field.name] || [];

      return (
        <>
          <select
            value={formData[field.name]}
            onChange={(e) =>
              handleChange(field.name, e.target.value)
            }
            className={commonClass}
          >
            <option value="">Select...</option>

            {options.map((item: any) => {
              const id = item.id ?? item.Id;
              const display =
                item.display ??
                item.Display ??
                item.name ??
                item.Name ??
                id;

              return (
                <option key={id} value={id}>
                  {display}
                </option>
              );
            })}
          </select>

          {isSubmitted && hasError && (
            <div className="text-red-500 text-sm mt-1">
              {errors[field.name]}
            </div>
          )}
        </>
      );
    }

    return (
      <>
        <input
          type={
            field.type.toLowerCase() === "datetime"
              ? "datetime-local"
              : field.type.toLowerCase() === "int" ||
                field.type.toLowerCase() === "decimal"
              ? "number"
              : field.type.toLowerCase() === "bool"
              ? "checkbox"
              : "text"
          }
          value={
            field.type.toLowerCase() === "bool"
              ? undefined
              : formData[field.name]
          }
          checked={
            field.type.toLowerCase() === "bool"
              ? formData[field.name]
              : undefined
          }
          onChange={(e) =>
            handleChange(
              field.name,
              field.type.toLowerCase() === "bool"
                ? e.target.checked
                : e.target.value
            )
          }
          className={
            field.type.toLowerCase() === "bool"
              ? ""
              : commonClass
          }
        />

        {isSubmitted && hasError && (
          <div className="text-red-500 text-sm mt-1">
            {errors[field.name]}
          </div>
        )}
      </>
    );
  };

  // ==========================
  // RENDER
  // ==========================

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white text-black w-[500px] rounded-lg shadow-lg p-6">
        <h3 className="text-lg font-semibold mb-4">
          Edit record in {modelName}
        </h3>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
          {fields.map((field) => (
            <div key={field.name}>
              <label className="block text-sm font-medium mb-1">
                {formatLabel(field.name)}
                {!field.isNullable && (
                  <span className="text-red-500 ml-1">*</span>
                )}
              </label>
              {renderInput(field)}
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
          >
            Cancel
          </button>

          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}