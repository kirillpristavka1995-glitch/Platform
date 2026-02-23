using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

namespace backend.Services;

public class CodeGenerationService : ICodeGenerationService
{
    public async Task<string> CreateModelAsync(string className)
    {
        if (string.IsNullOrWhiteSpace(className))
            throw new ArgumentException("ClassName is required");

        var rootNamespace = typeof(Program)
            .Assembly
            .GetName()
            .Name;

        var namespaceName = $"{rootNamespace}.Models";

        // === Guid Id ===
        var idProperty = SyntaxFactory.PropertyDeclaration(
                SyntaxFactory.ParseTypeName("Guid"),
                "Id")
            .AddModifiers(
                SyntaxFactory.Token(SyntaxKind.PublicKeyword))
            .AddAccessorListAccessors(
                SyntaxFactory.AccessorDeclaration(SyntaxKind.GetAccessorDeclaration)
                    .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)),
                SyntaxFactory.AccessorDeclaration(SyntaxKind.SetAccessorDeclaration)
                    .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)));

        // === required string Name ===
        var nameProperty = SyntaxFactory.PropertyDeclaration(
                SyntaxFactory.PredefinedType(
                    SyntaxFactory.Token(SyntaxKind.StringKeyword)),
                "Name")
            .AddModifiers(
                SyntaxFactory.Token(SyntaxKind.PublicKeyword),
                SyntaxFactory.Token(SyntaxKind.RequiredKeyword))
            .AddAccessorListAccessors(
                SyntaxFactory.AccessorDeclaration(SyntaxKind.GetAccessorDeclaration)
                    .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)),
                SyntaxFactory.AccessorDeclaration(SyntaxKind.SetAccessorDeclaration)
                    .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)));

        // === Класс ===
        var classDeclaration = SyntaxFactory.ClassDeclaration(className)
            .AddModifiers(SyntaxFactory.Token(SyntaxKind.PublicKeyword))
            .AddMembers(idProperty, nameProperty);

        // === File-scoped namespace ===
        var fileScopedNamespace = SyntaxFactory.FileScopedNamespaceDeclaration(
                SyntaxFactory.ParseName(namespaceName))
            .AddMembers(classDeclaration);

        // === Compilation unit + using ===
        var compilationUnit = SyntaxFactory.CompilationUnit()
            .AddUsings(
                SyntaxFactory.UsingDirective(
                    SyntaxFactory.ParseName("System")))
            .AddMembers(fileScopedNamespace)
            .NormalizeWhitespace();

        var code = compilationUnit.ToFullString();

        var directoryPath = Path.Combine(
            Directory.GetCurrentDirectory(),
            "Models");

        Directory.CreateDirectory(directoryPath);

        var filePath = Path.Combine(
            directoryPath,
            $"{className}.cs");

        await File.WriteAllTextAsync(filePath, code);

        return filePath;
    }

    public async Task AddPropertyAsync(
        string className,
        string propertyName,
        PropertyType propertyType,
        bool isRequired,
        string? targetClassName = null)
    {
        var filePath = Path.Combine(
            Directory.GetCurrentDirectory(),
            "Models",
            $"{className}.cs");

        if (!File.Exists(filePath))
            throw new FileNotFoundException("Model not found");

        var code = await File.ReadAllTextAsync(filePath);

        var tree = CSharpSyntaxTree.ParseText(code);
        var root = await tree.GetRootAsync();

        var classDeclaration = root
            .DescendantNodes()
            .OfType<ClassDeclarationSyntax>()
            .FirstOrDefault(c => c.Identifier.Text == className);

        if (classDeclaration is null)
            throw new Exception("Class not found");

        // 🔥 ЕСЛИ Reference
        if (propertyType == PropertyType.Reference)
        {
            if (string.IsNullOrWhiteSpace(targetClassName))
                throw new Exception("TargetClassName is required for Reference");

            var newClass = AddReferenceProperty(
                classDeclaration,
                propertyName,
                targetClassName,
                isRequired);

            var newRoot = root.ReplaceNode(classDeclaration, newClass);

            await File.WriteAllTextAsync(
                filePath,
                newRoot.NormalizeWhitespace().ToFullString());

            return;
        }

        // 🔹 иначе примитив
        var property = CreatePrimitiveProperty(
            propertyName,
            propertyType,
            isRequired);

        var updatedClass = classDeclaration.AddMembers(property);

        var updatedRoot = root.ReplaceNode(classDeclaration, updatedClass);

        await File.WriteAllTextAsync(
            filePath,
            updatedRoot.NormalizeWhitespace().ToFullString());
    }

    private PropertyDeclarationSyntax CreatePrimitiveProperty(
        string propertyName,
        PropertyType propertyType,
        bool isRequired)
    {
        var typeName = propertyType switch
        {
            PropertyType.String => isRequired ? "string" : "string?",
            PropertyType.Int => isRequired ? "int" : "int?",
            PropertyType.Decimal => isRequired ? "decimal" : "decimal?",
            PropertyType.Bool => isRequired ? "bool" : "bool?",
            PropertyType.DateTime => isRequired ? "DateTime" : "DateTime?",
            _ => throw new Exception("Unsupported type")
        };

        var property = SyntaxFactory.PropertyDeclaration(
                SyntaxFactory.ParseTypeName(typeName),
                propertyName)
            .AddModifiers(SyntaxFactory.Token(SyntaxKind.PublicKeyword));

        if (propertyType == PropertyType.String && isRequired)
        {
            property = property.AddModifiers(
                SyntaxFactory.Token(SyntaxKind.RequiredKeyword));
        }

        return property.AddAccessorListAccessors(
            SyntaxFactory.AccessorDeclaration(SyntaxKind.GetAccessorDeclaration)
                .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)),
            SyntaxFactory.AccessorDeclaration(SyntaxKind.SetAccessorDeclaration)
                .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)));
    }

    private ClassDeclarationSyntax AddReferenceProperty(
        ClassDeclarationSyntax classDeclaration,
        string propertyName,
        string targetClassName,
        bool isRequired)
    {
        // FK
        var fkType = isRequired ? "Guid" : "Guid?";

        var fkProperty = SyntaxFactory.PropertyDeclaration(
                SyntaxFactory.ParseTypeName(fkType),
                propertyName + "Id")
            .AddModifiers(SyntaxFactory.Token(SyntaxKind.PublicKeyword))
            .AddAccessorListAccessors(
                SyntaxFactory.AccessorDeclaration(SyntaxKind.GetAccessorDeclaration)
                    .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)),
                SyntaxFactory.AccessorDeclaration(SyntaxKind.SetAccessorDeclaration)
                    .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)));

        // Navigation type
        var navType = isRequired
            ? targetClassName
            : targetClassName + "?";

        var navProperty = SyntaxFactory.PropertyDeclaration(
                SyntaxFactory.ParseTypeName(navType),
                propertyName)
            .AddModifiers(SyntaxFactory.Token(SyntaxKind.PublicKeyword));

        if (isRequired)
        {
            navProperty = navProperty.AddModifiers(
                SyntaxFactory.Token(SyntaxKind.RequiredKeyword));
        }

        navProperty = navProperty.AddAccessorListAccessors(
            SyntaxFactory.AccessorDeclaration(SyntaxKind.GetAccessorDeclaration)
                .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)),
            SyntaxFactory.AccessorDeclaration(SyntaxKind.SetAccessorDeclaration)
                .WithSemicolonToken(SyntaxFactory.Token(SyntaxKind.SemicolonToken)));

        return classDeclaration.AddMembers(fkProperty, navProperty);
    }
}