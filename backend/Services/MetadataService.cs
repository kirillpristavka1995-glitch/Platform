using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using backend.DTOs;

namespace backend.Services;

public class MetadataService
{
    private readonly string _modelsPath;

    public MetadataService(IWebHostEnvironment env)
    {
        _modelsPath = Path.Combine(env.ContentRootPath, "Models");
    }

    public List<string> GetModelNames()
    {
        var files = Directory.GetFiles(_modelsPath, "*.cs");

        var modelNames = new List<string>();

        foreach (var file in files)
        {
            var code = File.ReadAllText(file);
            var tree = CSharpSyntaxTree.ParseText(code);
            var root = tree.GetCompilationUnitRoot();

            var classDeclarations = root.DescendantNodes()
                .OfType<ClassDeclarationSyntax>();

            foreach (var classDecl in classDeclarations)
            {
                modelNames.Add(classDecl.Identifier.Text);
            }
        }

        return modelNames;
    }

    public ModelMetadataDto? GetModelMetadata(string modelName)
    {
        var files = Directory.GetFiles(_modelsPath, "*.cs");

        foreach (var file in files)
        {
            var code = File.ReadAllText(file);
            var tree = CSharpSyntaxTree.ParseText(code);
            var root = tree.GetCompilationUnitRoot();

            var classDeclaration = root.DescendantNodes()
                .OfType<ClassDeclarationSyntax>()
                .FirstOrDefault(c => c.Identifier.Text == modelName);

            if (classDeclaration == null)
                continue;

            var dto = new ModelMetadataDto
            {
                Name = modelName
            };

            var properties = classDeclaration.Members
                .OfType<PropertyDeclarationSyntax>()
                .ToList();

            var propertyNames = properties
                .Select(p => p.Identifier.Text)
                .ToList();

            foreach (var prop in properties)
            {
                var rawType = prop.Type.ToString();
                var cleanType = rawType.Replace("?", "");
                var propertyName = prop.Identifier.Text;

                // 🔥 1. Пропускаем navigation свойства
                if (!IsPrimitiveOrGuid(cleanType))
                    continue;

                var propertyDto = new PropertyMetadataDto
                {
                    Name = propertyName,
                    Type = cleanType,
                    IsNullable = rawType.EndsWith("?"),
                    IsReference = false
                };

                // 🔥 2. Определяем reference
                if (cleanType == "Guid" && propertyName.EndsWith("Id"))
                {
                    var navigationName = propertyName.Replace("Id", "");

                    if (propertyNames.Contains(navigationName))
                    {
                        propertyDto.IsReference = true;
                        propertyDto.ReferenceTarget = navigationName;
                    }
                }

                dto.Properties.Add(propertyDto);
            }

            return dto;
        }

        return null;
    }

    private bool IsPrimitiveOrGuid(string type)
    {
        return type switch
        {
            "string" => true,
            "int" => true,
            "long" => true,
            "bool" => true,
            "decimal" => true,
            "double" => true,
            "DateTime" => true,
            "Guid" => true,
            _ => false
        };
    }
}