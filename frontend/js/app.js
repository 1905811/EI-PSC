// --------------------------------------------------
// GET HTML ELEMENTS
// --------------------------------------------------

const fileInput = document.getElementById("pdfFile");
const analyseButton = document.getElementById("analyseButton");

const statusSection = document.getElementById("statusSection");
const statusMessage = document.getElementById("statusMessage");

const resultsSection = document.getElementById("resultsSection");
const materialsContainer = document.getElementById("materialsContainer");
const textLength = document.getElementById("textLength");


// --------------------------------------------------
// ANALYSE BUTTON
// --------------------------------------------------

analyseButton.addEventListener("click", async () => {

    const file = fileInput.files[0];

    // Check that a PDF has been selected
    if (!file) {
        alert("Please select a PDF first.");
        return;
    }

    // Check the file extension
    if (!file.name.toLowerCase().endsWith(".pdf")) {
        alert("Please select a PDF file.");
        return;
    }

    // Update the page
    statusSection.classList.remove("hidden");
    resultsSection.classList.add("hidden");

    statusMessage.textContent = "Analysing paper...";
    materialsContainer.innerHTML = "";
    textLength.textContent = "";

    // Prevent repeated submissions while analysing
    analyseButton.disabled = true;
    analyseButton.textContent = "Analysing...";

    // Prepare uploaded file
    const formData = new FormData();
    formData.append("file", file);


    try {

        // Send the PDF to the backend.
        // Using a relative URL means the request goes to
        // the same Render domain serving this frontend.

        const response = await fetch("/analyse", {
            method: "POST",
            body: formData
        });


        // Read the server response
        const responseText = await response.text();

        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error(
                `The server returned an unexpected response: ${responseText.slice(0, 300)}`
            );
        }


        // Handle server errors
        if (!response.ok) {

            throw new Error(
                data.detail ||
                data.error ||
                `Server error: ${response.status}`
            );

        }


        // Check that the materials list exists
        if (!Array.isArray(data.materials)) {

            throw new Error(
                "The server response does not contain a materials list."
            );

        }


        // Display completion message
        statusMessage.textContent =
            `Analysis complete. ${data.materials.length} materials found.`;


        // Display extracted materials
        displayMaterials(data.materials);


        // Display extracted text length, if supplied
        if (data.text_length !== undefined) {

            textLength.textContent =
                `Extracted text length: ${data.text_length.toLocaleString()} characters`;

        }


        // Show results
        resultsSection.classList.remove("hidden");


    } catch (error) {

        statusMessage.textContent =
            `Analysis failed: ${error.message}`;

        console.error("Analysis error:", error);

    } finally {

        // Re-enable the button
        analyseButton.disabled = false;
        analyseButton.textContent = "Analyse Paper";

    }

});


// --------------------------------------------------
// DISPLAY MATERIAL RESULTS
// --------------------------------------------------

function displayMaterials(materials) {

    materialsContainer.innerHTML = "";


    if (materials.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "No materials were identified in this paper.";

        materialsContainer.appendChild(message);

        return;
    }


    materials.forEach(material => {

        // Create material card
        const card = document.createElement("div");

        card.className = "material-card";


        // Material name
        const heading = document.createElement("h3");

        heading.textContent =
            material.name || "Unnamed material";

        card.appendChild(heading);


        // Matched alias
        addMaterialField(
            card,
            "Matched alias",
            material.matched_alias || "N/A"
        );


        // Material role
        addMaterialField(
            card,
            "Role",
            material.role || "Unknown"
        );


        // Risk
        const risk = material.risk || "UNKNOWN";

        const riskClass =
            risk === "HIGH"
                ? "risk-high"
                : "risk-unknown";

        const riskParagraph = document.createElement("p");

        const riskLabel = document.createElement("strong");

        riskLabel.textContent = "Risk: ";

        const riskValue = document.createElement("span");

        riskValue.textContent = risk;
        riskValue.className = riskClass;

        riskParagraph.appendChild(riskLabel);
        riskParagraph.appendChild(riskValue);

        card.appendChild(riskParagraph);


        // Source
        addMaterialField(
            card,
            "Source",
            material.source || "Unknown"
        );


        // Confidence
        addMaterialField(
            card,
            "Confidence",
            material.confidence ?? "N/A"
        );


        // Add card to page
        materialsContainer.appendChild(card);

    });

}


// --------------------------------------------------
// ADD A FIELD TO A MATERIAL CARD
// --------------------------------------------------

function addMaterialField(card, label, value) {

    const paragraph = document.createElement("p");

    const strong = document.createElement("strong");

    strong.textContent = `${label}: `;

    const text = document.createTextNode(String(value));

    paragraph.appendChild(strong);
    paragraph.appendChild(text);

    card.appendChild(paragraph);

}
