import { mkdir, writeFile } from "fs/promises";

import openapi from "../openapi.json" assert { type: 'json' };

const targetDirectory = "src/lib/spotify/model";

async function generateSpotifyClient() {
  console.log("\nLaunched generate-spotify-client script");
  console.log('Generating Spotify client from OpenApi spec file...\n')
  await mkdir(targetDirectory, { recursive: true }); // Generate target directory

  const schemas = openapi.components.schemas;
  const typesToGenerate = Object.keys(schemas);

  for (const typeName of typesToGenerate) {
    const typeSchema = schemas[typeName];
    generateType(typeName, typeSchema);
  }
}

function generateType(typeName, typeSchema) {  
  console.log(`Generating type ${typeName}...`);

  const generatedCode = getGeneratedCode(typeName, typeSchema);

  writeFile(`${targetDirectory}/${typeName}.ts`, generatedCode);
}


function getGeneratedCode(typeName, typeSchema) {
  const imports = new Set();
  const generatedType = getGeneratedType(typeSchema, imports);
  const importLines = Array.from(imports)
    .map(importedType => `import { ${importedType} } from "./${importedType}";`)
    .join('\n');
  const separator = imports.size > 0 ? '\n\n' : '';
  return `${importLines}${separator}export type ${typeName} = ${generatedType};`;
}

function getGeneratedType(typeSchema, imports) {
  if (typeSchema.$ref) {
    const refPath = typeSchema.$ref;
    const typeName = refPath.split('/').pop();
    imports.add(typeName);
    return typeName;
  }

  if (typeSchema.oneOf) {
    const unionTypes = typeSchema.oneOf.map(schema => {
      return getGeneratedType(schema, imports);
    });
    return `(${unionTypes.join(' | ')})`;
  }

  if (typeSchema.allOf) {
    const intersectionTypes = typeSchema.allOf.map(schema => {
      return getGeneratedType(schema, imports);
    });
    return intersectionTypes.join(' & ');
  }

  const schemaType = typeSchema.type;

  switch (schemaType) {
    case "number":
    case "integer":
      return "number";
    case "string":
      if (typeSchema.enum) {
        const enumValues = typeSchema.enum.map(value => `"${value}"`);
        return enumValues.join(' | ');
      }
      return "string";
    case "boolean":
      return "boolean";
    case "array":
      if (!typeSchema.items) {
        return "unknown[]";
      }
      const itemType = getGeneratedType(typeSchema.items, imports);
      return `${itemType}[]`;
      
    case "object":
      if (!typeSchema.properties) {
        return "";
      }
      const properties = typeSchema.properties;
      const propertyNames = Object.keys(properties);
      const requiredFields = typeSchema.required || [];
      
      const propertyStrings = propertyNames.map(propName => {
        const propSchema = properties[propName];
        const propType = getGeneratedType(propSchema, imports);
        const isRequired = requiredFields.includes(propName);
        const optionalMarker = isRequired ? "" : "?";
        
        return `  ${propName}${optionalMarker}: ${propType};`;
      });
      
      return `{\n${propertyStrings.join('\n')}\n}`;
    default:
      return "";
  }
}

generateSpotifyClient();