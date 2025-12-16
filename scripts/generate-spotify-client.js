import { mkdir, writeFile } from "fs/promises";

import openapi from "../openapi.json" assert { type: 'json' };
import { stringify } from "querystring";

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

  const generatedCode = getGeneratedCode(typeName, typeSchema,[]);

  writeFile(`${targetDirectory}/${typeName}.ts`, generatedCode);
}

function getGeneratedCode(typeName, typeSchema) {
  const imports = new Set();
  const generatedType = getGeneratedType(typeSchema,imports);
  const importLines = [...imports]
  // A COMPLETER
  return (newString + `export type ${typeName} = ${generatedType};`);
}

function getGeneratedType(typeSchema,imports) {
  if (typeSchema.$ref){
    const refTypeName = "";
  }
  const schemaType = typeSchema.type;
  if (typeSchema.$ref != undefined){
    if (!imports.contains(typeSchema.key)){imports.push(typeSchema.key);}
    return "";
  }
  // TO DO: Generate typescript code from schema
  switch (schemaType) {
    case "number": return "number"
    case "integer": return "number"
    case "string": return "string"
    case "boolean": return "boolean"
    case "array": return "array"
    case "object": try { 
                        for (const property in typeSchema.properties){
                          getGenerated (property, imports)
                        }
                        if (typeSchema.properties){ 
                          const newString = Object.keys(typeSchema.properties).map((key) => 
                          `\n${key} :  ${getGeneratedType(typeSchema.properties[key])};\n`);
                          return ("{"+ newString + "}")}
                        else {return "object"}}
                  catch (TypeError){
                    return ""
                  }
    default:
      return "";
  }
}


generateSpotifyClient();