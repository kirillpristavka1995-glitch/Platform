import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:5030/api",
});

/* ================= MODELS ================= */

export const getModels = () => {
  return api.get<string[]>("/metadata/models");
};

export const createModel = (className: string) => {
  return api.post("/codegeneration/create-model", {
    className,
  });
};

/* ================= METADATA ================= */

export interface PropertyMetadata {
  name: string;
  type: string;
  isNullable: boolean;
  isReference: boolean;
  referenceTarget?: string | null;
}

export interface ModelMetadataResponse {
  name: string;
  properties: PropertyMetadata[];
}

export const getModelMetadata = (className: string) => {
  return api.get<ModelMetadataResponse>(
    `/metadata/models/${className}`
  );
};

/* ================= ADD PROPERTY ================= */

const propertyTypeMap: Record<string, string> = {
  string: "String",
  int: "Int",
  decimal: "Decimal",
  bool: "Bool",
  datetime: "DateTime",
  reference: "Reference",
};

export const addProperty = (
  className: string,
  propertyName: string,
  propertyType: string,
  isRequired: boolean,
  targetClassName?: string
) => {
  return api.post("/codegeneration/add-property", {
    className,
    propertyName,
    propertyType: propertyTypeMap[propertyType], // 🔥 ВАЖНО
    isRequired,
    targetClassName:
      propertyType === "reference" ? targetClassName : null,
  });
};

/* ================= DATA ================= */

export const getModelData = (modelName: string) => {
  return api.get(`/data/${modelName}`);
};

export const getById = (modelName: string, id: string) => {
  return api.get(`/data/${modelName}/${id}`);
};

export const createRecord = (modelName: string, data: any) => {
  return api.post(`/data/${modelName}`, data);
};

export const updateRecord = (
  modelName: string,
  id: string,
  data: any
) => {
  return api.put(`/data/${modelName}/${id}`, data);
};

export const deleteRecord = (
  modelName: string,
  id: string
) => {
  return api.delete(`/data/${modelName}/${id}`);
};

export const getLookup = (modelName: string) => {
  return api.get(`/lookup/${modelName}`);
};