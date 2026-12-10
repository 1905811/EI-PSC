// --------------------------------------------------
// GET HTML ELEMENTS
// --------------------------------------------------

const fileInput = document.getElementById("pdfFile");
const analyseButton = document.getElementById("analyseButton");

const statusSection = document.getElementById("statusSection");
const statusMessage = document.getElementById("statusMessage");

const resultsSection = document.getElementById("resultsSection");
const analysisSummary = document.getElementById("analysisSummary");
const materialsContainer = document.getElementById("materialsContainer");
const additionalDataContainer = document.getElementById("additionalDataContainer");
const rawJson = document.getElementById("rawJson");


// --------------------------------------------------
// ANALYSE BUTTON
// --------------------------------------------------

analyseButton.addEventListener("click", async () => {

    const file = fileInput.files[0];

    if (!file) {
        alert("Please select a PDF first.");
        return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
        alert("Please select a PDF file.");
        return;
    }

    statusSection.classList.remove("hidden");
    resultsSection.classList.add("hidden");

    statusMessage.textContent = "Analysing paper...";

    materialsContainer.replaceChildren();
    analysisSummary.replaceChildren();
    additionalDataContainer.replaceChildren();
    rawJson.textContent = "";

    analyseButton.disabled = true;
    analyseButton.textContent = "Analysing...";

    const formData = new FormData();
    formData.append("file", file);


    try {

        const response = await fetch("/analyse", {
            method: "POST",
            body: formData
        });

        const responseText = await response.text();

        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error(
                `The server returned an unexpected response: ${responseText.slice(0, 300)}`
            );
        }


        if (!response.ok) {
            throw new Error(
                data.detail ||
                data.error ||
                `Server error: ${response.status}`
            );
        }


        if (!Array.isArray(data.materials)) {
            throw new Error(
                "The server response does not contain a materials list."
            );
        }


        statusMessage.textContent =
            `Analysis complete. ${data.materials.length} materials found.`;


        displayResults(data);

        resultsSection.classList.remove("hidden");

    } catch (error) {

        statusMessage.textContent =
            `Analysis failed: ${error.message}`;

        console.error("Analysis error:", error);

    } finally {

        analyseButton.disabled = false;
        analyseButton.textContent = "Analyse Paper";

    }

});


// --------------------------------------------------
// DISPLAY COMPLETE RESULTS
// --------------------------------------------------

function displayResults(data) {

    const materials = data.materials;

    displayAnalysisSummary(data);
    displayMaterials(materials);
    displayAdditionalData(data);

    // Keep the complete response available for inspection.
    rawJson.textContent = JSON.stringify(data, null, 2);

}


// --------------------------------------------------
// DISPLAY ANALYSIS SUMMARY
// --------------------------------------------------

function displayAnalysisSummary(data) {

    const summary = document.createElement("div");
    summary.className = "summary-grid";

    addSummaryItem(
        summary,
        "Materials found",
        data.materials.length
    );

    if (data.text_length !== undefined) {

        addSummaryItem(
            summary,
            "Extracted text length",
            `${formatNumber(data.text_length)} characters`
        );

    }

    analysisSummary.appendChild(summary);

}


// --------------------------------------------------
// DISPLAY MATERIALS
// --------------------------------------------------

function displayMaterials(materials) {

    materialsContainer.replaceChildren();

    const heading = document.createElement("h2");
    heading.textContent = "Materials Found";

    materialsContainer.appendChild(heading);


    if (materials.length === 0) {

        const message = document.createElement("p");
        message.textContent =
            "No materials were identified in this paper.";

        materialsContainer.appendChild(message);

        return;
    }


    materials.forEach((material, index) => {

        const card = document.createElement("article");
        card.className = "material-card";


        // ------------------------------------------
        // MATERIAL HEADING
        // ------------------------------------------

        const heading = document.createElement("h3");

        const materialName =
            material && typeof material === "object"
                ? material.name
                : null;

        heading.textContent =
            materialName !== undefined && materialName !== null && materialName !== ""
                ? String(materialName)
                : `Material ${index + 1}`;

        card.appendChild(heading);


        const number = document.createElement("p");
        number.className = "material-number";
        number.textContent = `Material ${index + 1}`;

        card.appendChild(number);


        // ------------------------------------------
        // QUICK SUMMARY
        // ------------------------------------------

        const summaryFields = document.createElement("div");
        summaryFields.className = "material-summary";


        if (material && typeof material === "object" && !Array.isArray(material)) {

            if ("matched_alias" in material) {
                addMaterialField(
                    summaryFields,
                    "Matched alias",
                    material.matched_alias
                );
            }

            if ("source" in material) {
                addMaterialField(
                    summaryFields,
                    "Source",
                    material.source
                );
            }

            if ("confidence" in material) {
                addMaterialField(
                    summaryFields,
                    "Confidence",
                    material.confidence
                );
            }

            if ("risk" in material) {
                addMaterialField(
                    summaryFields,
                    "Risk",
                    material.risk
                );
            }

        }

        card.appendChild(summaryFields);


        // ------------------------------------------
        // ALL MATERIAL DATA
        // ------------------------------------------

        const details = document.createElement("details");
        details.className = "material-details";

        const summary = document.createElement("summary");
        summary.textContent = "View all extracted information";

        details.appendChild(summary);


        const fieldsContainer = document.createElement("div");
        fieldsContainer.className = "all-material-fields";

        if (material && typeof material === "object") {

            if (Array.isArray(material)) {

                renderValue(
                    fieldsContainer,
                    "Material data",
                    material
                );

            } else {

                Object.entries(material).forEach(([key, value]) => {
                    renderValue(fieldsContainer, key, value);
                });

            }

        } else {

            renderValue(fieldsContainer, "Material data", material);

        }

        details.appendChild(fieldsContainer);
        card.appendChild(details);


        materialsContainer.appendChild(card);

    });

}


// --------------------------------------------------
// DISPLAY ADDITIONAL TOP-LEVEL RESPONSE DATA
// --------------------------------------------------

function displayAdditionalData(data) {

    additionalDataContainer.replaceChildren();

    const additionalFields = Object.entries(data).filter(
        ([key]) => key !== "materials" && key !== "text_length"
    );

    if (additionalFields.length === 0) {
        return;
    }


    const details = document.createElement("details");
    details.className = "additional-data";

    const summary = document.createElement("summary");
    summary.textContent = "View other extracted response data";

    details.appendChild(summary);


    const container = document.createElement("div");
    container.className = "additional-fields";

    additionalFields.forEach(([key, value]) => {
        renderValue(container, key, value);
    });

    details.appendChild(container);
    additionalDataContainer.appendChild(details);

}


// --------------------------------------------------
// RECURSIVE DATA RENDERING
// --------------------------------------------------

function renderValue(container, key, value) {

    const field = document.createElement("div");
    field.className = "data-field";


    const label = document.createElement("strong");
    label.className = "field-label";
    label.textContent = formatLabel(key);

    field.appendChild(label);


    // Null values
    if (value === null) {

        const text = document.createElement("span");
        text.className = "field-value empty-value";
        text.textContent = "null";

        field.appendChild(text);
        container.appendChild(field);

        return;
    }


    // Undefined values
    if (value === undefined) {

        const text = document.createElement("span");
        text.className = "field-value empty-value";
        text.textContent = "undefined";

        field.appendChild(text);
        container.appendChild(field);

        return;
    }


    // Arrays
    if (Array.isArray(value)) {

        if (value.length === 0) {

            const text = document.createElement("span");
            text.className = "field-value empty-value";
            text.textContent = "(empty list)";

            field.appendChild(text);

        } else {

            const list = document.createElement("ul");
            list.className = "nested-list";

            value.forEach((item, index) => {

                const listItem = document.createElement("li");

                if (item !== null && typeof item === "object") {

                    renderValue(
                        listItem,
                        `Item ${index + 1}`,
                        item
                    );

                } else {

                    listItem.textContent = formatPrimitive(item);

                }

                list.appendChild(listItem);

            });

            field.appendChild(list);

        }

        container.appendChild(field);

        return;
    }


    // Nested objects
    if (typeof value === "object") {

        const nestedDetails = document.createElement("details");
        nestedDetails.className = "nested-object";

        const nestedSummary = document.createElement("summary");
        nestedSummary.textContent = "View nested data";

        nestedDetails.appendChild(nestedSummary);


        const nestedContainer = document.createElement("div");
        nestedContainer.className = "nested-fields";

        const entries = Object.entries(value);

        if (entries.length === 0) {

            const empty = document.createElement("p");
            empty.textContent = "(empty object)";
            nestedContainer.appendChild(empty);

        } else {

            entries.forEach(([nestedKey, nestedValue]) => {
                renderValue(nestedContainer, nestedKey, nestedValue);
            });

        }

        nestedDetails.appendChild(nestedContainer);
        field.appendChild(nestedDetails);

        container.appendChild(field);

        return;
    }


    // Strings, numbers and booleans
    const text = document.createElement("span");
    text.className = "field-value";
    text.textContent = formatPrimitive(value);

    field.appendChild(text);
    container.appendChild(field);

}


// --------------------------------------------------
// ADD MATERIAL FIELD
// --------------------------------------------------

function addMaterialField(container, label, value) {

    const paragraph = document.createElement("p");

    const strong = document.createElement("strong");
    strong.textContent = `${formatLabel(label)}: `;

    const text = document.createElement("span");
    text.textContent = formatPrimitive(value);

    paragraph.appendChild(strong);
    paragraph.appendChild(text);

    container.appendChild(paragraph);

}


// --------------------------------------------------
// ADD SUMMARY ITEM
// --------------------------------------------------

function addSummaryItem(container, label, value) {

    const item = document.createElement("div");
    item.className = "summary-item";

    const heading = document.createElement("strong");
    heading.textContent = label;

    const text = document.createElement("span");
    text.textContent = formatPrimitive(value);

    item.appendChild(heading);
    item.appendChild(text);

    container.appendChild(item);

}


// --------------------------------------------------
// FORMAT FIELD LABELS
// --------------------------------------------------

function formatLabel(value) {

    return String(value)
        .replace(/_/g, " ")
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/\b\w/g, character => character.toUpperCase());

}


// --------------------------------------------------
// FORMAT PRIMITIVE VALUES
// --------------------------------------------------

function formatPrimitive(value) {

    if (value === null) {
        return "null";
    }

    if (value === undefined) {
        return "undefined";
    }

    if (typeof value === "boolean") {
        return value ? "true" : "false";
    }

    if (typeof value === "number") {
        return formatNumber(value);
    }

    if (typeof value === "string") {
        return value === "" ? "(empty string)" : value;
    }

    return String(value);

}


// --------------------------------------------------
// FORMAT NUMBERS
// --------------------------------------------------

function formatNumber(value) {

    if (typeof value !== "number") {
        return String(value);
    }

    return value.toLocaleString();

}