//Name: Nadine Hall
//Description: 

//Local Storage
//fetch ingredients from local storage "ingredients"
function getPantry(){
    const data = localStorage.getItem("ingredients");
    return data ? JSON.parse(data) : [];
}
//save ingredients to local storage undewr the key "ingredients"
function savePantry(ingredients){
    localStorage.setItem("ingredients", JSON.stringify(ingredients));
}
//fetch recipes from local storage "recipes"
function getRecipes(){
    const data = localStorage.getItem("recipes");
    return data ? JSON.parse(data): [];
}
//save recipes to local storage under the key "recipes"
function saveRecipes(recipes){
    localStorage.setItem("recipes", JSON.stringify(recipes));
}

//generate a unique ID
function generateID(){
    return crypto.randomUUID();
}

//Conversion logic
//how many tsp in volume units
const volumeConversions = { 
    tsp: 1, 
    tbsp: 3, 
    cup: 48, 
    ml: 0.202884
};
//how many g in weight units
const weightConversions = {
    g: 1, 
    oz: 28.3495
};

//function for volume, weight, and discrete units
//returns converted values as a number, or null if units are not compatible.
function convertUnit(amount, fromUnit, toUnit){
    if (amount === null || amount === undefined || isNaN(amount)) return 0;
    if (fromUnit === toUnit) return amount;

    if(volumeConversions[fromUnit] && volumeConversions[toUnit]){
        const tspAmount = amount * volumeConversions[fromUnit];
        return tspAmount / volumeConversions[toUnit];
    }
     if(weightConversions[fromUnit] && weightConversions[toUnit]){
        const gAmount = amount * weightConversions[fromUnit];
        return gAmount / weightConversions[toUnit];
    }
    //incompatible types return null
    return null;
}

//format values into cooking fractions (ie: 1/8, 1/4, 1/2, etc..)
function formatQuantity(value){
    if (value === null || value === undefined || isNaN(value)){
        return "0";
    }
    //separates decimals from the whole number for conversion
    const number = Number(value);
    const whole = Math.floor(number);
    const decimal = (number - whole).toFixed(2);
    //converts the separated decimal into a whole number
    const fractions = [
        {decimal: 0.125, text: "1/8"},
        {decimal: 0.25, text: "1/4"},
        {decimal: 1 / 3, text: "1/3"},
        {decimal: 0.5, text: "1/2"},
        {decimal: 2/3, text: "2/3"},
        {decimal: 0.75, text: "3/4"},
    ];

    if (decimal === "0.00"){
        return String(whole);
    }else if (decimal === "1.00"){
        return String(whole + 1);
    }

    for (let fraction of fractions){
        if (decimal === fraction.decimal.toFixed(2)){
            if (whole > 0){
                return `${whole} ${fraction.text}`
            }else{
                return fraction.text
            }
        }
    }
    return String(Number(number.toFixed(2)));

}
//pluralizes quantity (ie: 1 cup vs 2 cups)
function pluralizeUnit(unit, quantity){
    if (unit === "unit" || unit === "cup"){
        return Math.abs(Number(quantity)) === 1 ? unit : `${unit}s`  
    }
    return unit;
}
//global variables showing current page and active parameters
let currentView = "home";
let viewParameters = {};
let currentRecipeScale = 1
let editingId = null;

//event handler for navigation tabs
function changeView(e){
    const selectedView = e.currentTarget.getAttribute("data-view");
    navigateTo(selectedView);
}

//updates application and switches to active tab
function navigateTo(view, params = {}){
    //update state variables with new route and parameters
    currentView = view;
    viewParameters = params;

    //highlight only the matching navigation button
    document.querySelectorAll(".nav-btn").forEach(btn => {
        if (btn.getAttribute("data-view") === view){
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    });

    //trigger the UI to re-render the new active view
    renderView();
}

//hide all sections, only show the targeted view
function renderView(){
    document.querySelectorAll(".view-section").forEach(sec => {
        sec.classList.add("hidden");
    });

    const targetSection = document.getElementById(`view-${currentView}`);
    if (targetSection){
        targetSection.classList.remove("hidden");
    }

    if (currentView === "ingredients"){
        pantryList();
    } else if (currentView === "ingredient-form"){
        setupIngredientForm(viewParameters.id);
    } else if (currentView === "recipes"){
        renderRecipesList();
    } else if (currentView === "recipe-form"){
        setupRecipeForm(viewParameters.id);
    } else if (currentView === "recipe-detail"){
        currentRecipeScale = 1;
        renderRecipeDetail(viewParameters.id);
    }
}
//display success and error flash notifications, then auto-hide after 3.5s
function showFlash(message, isError = false){
    const flash = document.getElementById("flash-message");
    if(!flash) return;
    flash.textContent = message;
    flash.className = isError ? "flash-error" : "flash-success"
    setTimeout(()=> {
        flash.classList.add("hidden");
    }, 3500);
}
//Filter, sort, and render pantry ingredienr cards
function pantryList(){
    const container = document.getElementById("pantry-list-container");
    const searchInput = document.getElementById("pantry-search");
    const filterPantry = searchInput ? searchInput.value.toLowerCase().trim(): "";


    //clear container so filtering doesnt duplicate cards
    container.textContent =""

    let pantry = getPantry().filter((item) => item.name.toLowerCase().includes(filterPantry));

    //sort ascending
    pantry.sort((a,b) => a.quantity - b.quantity);

    //give the user a message if the pantry is empty
    if (pantry.length === 0){
        const emptyPantry = document.createElement("p");
        emptyPantry.textContent = "Nothing found in the pantry.";
        container.appendChild(emptyPantry);
        return;
    }

    for(let item of pantry){
        let {id, name, type, quantity, unit} = item

    //creating card container and checking for low stock
    const card = document.createElement("div");
    card.className = "card";

    const isLowStock = type === "discrete" ? quantity < 3 : quantity < 1;

    //building the ingredient title
    const title = document.createElement("h3");
    title.textContent = name;

    if (isLowStock){
        title.classList.add("low-stock")
    }

    //quantity and unit text
    const qtyP = document.createElement("p");
    const formattedQty = type === "discrete" ? Math.round(quantity) : formatQuantity(quantity);

    //pluralizes quantity (ie: 1 cup vs 2 cups)
    const unitLabel = pluralizeUnit(unit, quantity)

    //puts the formatted text into the paragraph tag for qtyP
    qtyP.textContent = `In Pantry: ${formattedQty} ${unitLabel} (${type})`;

    //highjlight an ingrediant if it is low in stock
    if (isLowStock){
        qtyP.classList.add("low-stock")
    }
    //create Top Up / Edit and Delete buttons
    const topUpBtn = document.createElement("button");
    topUpBtn.textContent = "Top Up / Edit"
    topUpBtn.className = 'btn';
    topUpBtn.addEventListener("click", () => {
        navigateTo("ingredient-form", {id: id});
    });

    //create Top Up / Edit and Delete buttons
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete"
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.addEventListener("click", () => {
        deleteIngredient(id);
    });

    //attach everything to the page
    card.appendChild(title);
    card.appendChild(qtyP);
    card.appendChild(topUpBtn);
    card.appendChild(deleteBtn);
    container.appendChild(card);
        
    }

}
//delete an ingredient from the pantry and re-render the list
function deleteIngredient(id){
    const updatePantry = getPantry().filter(item => item.id !== id);
    savePantry(updatePantry);
    showFlash("ingredient deleted.");
    pantryList();
}

//helper to look up a single ingredient by ID
function getIngredientById(id){
    const pantry = getPantry();
    for (let item of pantry){
        if(item.id === id){
            return item;
        }
    }
    return null;
}

//show/hide discrete vs measured and direct vs servings form fields
function toggleIngredientFormSections(){
    const isDiscrete = document.getElementById("ing-type").value === "discrete";
    const isDirect = document.getElementById("ing-input-mode").value === "direct";

    document.getElementById("discrete-fields").classList.toggle("hidden", !isDiscrete);
    document.getElementById("measured-fields").classList.toggle("hidden", isDiscrete);
    document.getElementById("direct-input-fields").classList.toggle("hidden", !isDirect);
    document.getElementById("servings-input-fields").classList.toggle("hidden", isDirect);
}

//prepare ingredient form for adding a new item or topping up an existing one
function setupIngredientForm(id = null){
    const form = document.getElementById("ingredient-form");
    const typeSelect = document.getElementById("ing-type");
    const canonicalGroup = document.getElementById("canonical-unit-group");
    form.reset();
    editingId = id;

    const item = id ? getIngredientById(id) : null;
    if (item){
        document.getElementById("ingredient-form-title").textContent = `Top Up: ${item.name}`;
        document.getElementById("ing-name").value = item.name;
        if (item.type){
            typeSelect.value = item.type;
        }
        typeSelect.disabled = true;
        canonicalGroup.classList.add("hidden");
        if (item.type === "measured" && item.unit){
            document.getElementById("ing-canonical-unit").value = item.unit;
            document.getElementById("ing-direct-unit").value = item.unit;
            document.getElementById("ing-serving-unit").value = item.unit;
        }
    } else {
        document.getElementById("ingredient-form-title").textContent = "Add Ingredient";
        typeSelect.disabled = false;
        canonicalGroup.classList.remove("hidden");
    }
    toggleIngredientFormSections();
}

//save new ingredient or add top-up amount to existing ingredient
function handleIngredientSubmit(e){
    e.preventDefault();

    //read from current values and check if an existing item is being topped off
    const name = document.getElementById("ing-name").value.trim();
    const type = document.getElementById("ing-type").value;
    let pantry = getPantry();
    const existingItem = editingId ? getIngredientById(editingId) : null;

    let addedQuantity = 0;
    let canonicalUnit = "unit";

    if (type === "discrete"){
        //discrete items are always stored as whole numbers in "unit"
        const rawQty = Math.max(0, parseFloat(document.getElementById("ing-discrete-qty").value) || 0);
        addedQuantity = Math.round(rawQty);
    } else {
        //keep existing canonical unit when topping up, or read the chosen unit for new items
        canonicalUnit = existingItem ? existingItem.unit : document.getElementById("ing-canonical-unit").value;
        const isDirect = document.getElementById("ing-input-mode").value === "direct";

        let rawAmount = 0;
        let fromUnit = canonicalUnit;
        if (isDirect){
            //read direct measurment amount and unit
            rawAmount = Math.max(0, parseFloat(document.getElementById("ing-direct-qty").value) || 0);
            fromUnit = document.getElementById("ing-direct-unit").value;
        } else {
            //calcculate total package quantity (packages * serving size)
            const pkgCount = Math.max(0, parseFloat(document.getElementById("ing-pkg-count").value) || 0);
            const servingSize = Math.max(0, parseFloat(document.getElementById("ing-serving-size").value) || 0);
            rawAmount = pkgCount * servingSize;
            fromUnit = document.getElementById("ing-serving-unit").value;
        }
        //convert entered amount into the ingredient;s canonical storage unit
        const converted = convertUnit(rawAmount, fromUnit, canonicalUnit);
        if (converted === null){
            showFlash(`Cannot convert ${fromUnit} to ${canonicalUnit}!`, true);
            return;
        }
        addedQuantity = converted;
    }

    if (existingItem){
        //add new amount to existing pantry stock
        let newTotal = existingItem.quantity + addedQuantity;
        if (existingItem.type === "discrete") newTotal = Math.round(newTotal);
        pantry = pantry.map(item => item.id === editingId ? { ...item, name, quantity: newTotal } : item);
        showFlash(`Topped up ${name}!`);
    } else {
        //create brand-new pantry record with a uniquely generated id
        pantry.push({ id: generateID(), name, type, quantity: addedQuantity, unit: canonicalUnit });
        showFlash(`Added ${name} to pantry!`);
    }

    savePantry(pantry);
    navigateTo("ingredients");
}
//helper to look up a single recipe by ID
function getRecipeById(id){
    const recipes = getRecipes();
    for (let recipe of recipes){
        if (recipe.id === id){
            return recipe;
        }
    }
    return null;
}

//render all saved recipes on the Recipes view
function renderRecipesList(){
    const recipeContainer = document.getElementById("recipes-list-container");
    const recipes = getRecipes();
    recipeContainer.textContent = "";

    if (recipes.length === 0){
        const emptyMessage = document.createElement("p");
        emptyMessage.textContent = "No recipes saved yet. Click '+ Add Recipe' to create one!";
        recipeContainer.appendChild(emptyMessage);
        return;
    }

    for (let recipe of recipes){
        const recipeCard = document.createElement("div");
        recipeCard.className = "card";

        //display thumbnail image if optional imageUrl was provided
        if (recipe.imageUrl){
            const recipeImage = document.createElement("img");
            recipeImage.className = "recipe-thumb";
            recipeImage.src = recipe.imageUrl;
            recipeImage.alt = recipe.name;
            recipeCard.appendChild(recipeImage);
        }

        const recipeTitle = document.createElement("h3");
        recipeTitle.textContent = recipe.name;

        const countParagraph = document.createElement("p");
        countParagraph.textContent = `Ingredients: ${recipe.ingredients.length}`;

        const viewButton = document.createElement("button");
        viewButton.textContent = "View / Cook";
        viewButton.className = "btn";
        viewButton.addEventListener("click", () => {
            navigateTo("recipe-detail", { id: recipe.id });
        });
        //edit button for recipes
        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "btn btn-secondary";
        editButton.addEventListener("click", () => {
            navigateTo("recipe-form", { id: recipe.id });
        });
        //delete button for recipes
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "btn btn-danger";
        deleteButton.addEventListener("click", () => {
            deleteRecipe(recipe.id);
        });

        recipeCard.appendChild(recipeTitle);
        recipeCard.appendChild(countParagraph);
        recipeCard.appendChild(viewButton);
        recipeCard.appendChild(editButton);
        recipeCard.appendChild(deleteButton);
        recipeContainer.appendChild(recipeCard);
    }
}

//delete a recipe and re-render the list
function deleteRecipe(id){
    const updatedRecipes = getRecipes().filter(recipe => recipe.id !== id);
    saveRecipes(updatedRecipes);
    showFlash("Recipe deleted.");
    renderRecipesList();
}

//add a dynamic ingredient row to the recipe form and lock unit if discrete
function addRecipeIngredientRow(selectedIngredientId = "", savedQuantity = 1, savedUnit = "cup"){
    const pantry = getPantry();
    //prevent adding a row if the user has no items in their pantry
    if (pantry.length === 0){
        showFlash("Add ingredients to your pantry first!", true);
        return;
    }

    const row = document.createElement("div");
    row.className = "recipe-ing-row";
    //build the ingredient dropdown, populate it with current pantry items
    const ingredientSelect = document.createElement("select");
    ingredientSelect.className = "rec-ing-id";
    for (let pantryItem of pantry){
        const option = document.createElement("option");
        option.value = pantryItem.id;
        option.textContent = `${pantryItem.name} (${pantryItem.type})`;
        if (pantryItem.id === selectedIngredientId){
            option.selected = true;
        }
        ingredientSelect.appendChild(option);
    }
    //numeric quantity input
    const quantityInput = document.createElement("input");
    quantityInput.className = "rec-ing-qty";
    quantityInput.type = "number";
    quantityInput.min = "0.01";
    quantityInput.step = "any";
    quantityInput.value = savedQuantity;
    quantityInput.required = true;

    //measurement unit dropdown
    const unitSelect = document.createElement("select");
    unitSelect.className = "rec-ing-unit";
    const availableUnits = ["unit", "tsp", "tbsp", "cup", "ml", "g", "oz"];
    for (let unitName of availableUnits){
        const option = document.createElement("option");
        option.value = unitName;
        option.textContent = unitName;
        if (unitName === savedUnit){
            option.selected = true;
        }
        unitSelect.appendChild(option);
    }

    //lock unit dropdown to "unit" when a discrete pantry item is selected
    function syncDiscreteUnitLock(){
        const selectedItem = getIngredientById(ingredientSelect.value);
        if (selectedItem && selectedItem.type === "discrete"){
            unitSelect.value = "unit";
            unitSelect.disabled = true;
        } else {
            unitSelect.disabled = false;
            if (unitSelect.value === "unit" && selectedItem){
                unitSelect.value = selectedItem.unit;
            }
        }
    }

    ingredientSelect.addEventListener("change", syncDiscreteUnitLock);
    syncDiscreteUnitLock();

    const removeRowButton = document.createElement("button");
    removeRowButton.textContent = "X";
    removeRowButton.className = "btn btn-danger";
    removeRowButton.type = "button";
    removeRowButton.addEventListener("click", () => {
        row.remove();
    });

    row.appendChild(ingredientSelect);
    row.appendChild(quantityInput);
    row.appendChild(unitSelect);
    row.appendChild(removeRowButton);
    document.getElementById("recipe-ingredients-container").appendChild(row);
}

//prepare recipe form for creating a new recipe or editing an existing one
function setupRecipeForm(id = null){
    const recipeForm = document.getElementById("recipe-form");
    const formTitle = document.getElementById("recipe-form-title");
    const rowsContainer = document.getElementById("recipe-ingredients-container");

    recipeForm.reset();
    rowsContainer.textContent = "";
    editingId = id;

    const existingRecipe = id ? getRecipeById(id) : null;

    if (existingRecipe){
        formTitle.textContent = `Edit Recipe: ${existingRecipe.name}`;
        document.getElementById("rec-name").value = existingRecipe.name;
        document.getElementById("rec-image").value = existingRecipe.imageUrl || "";
        document.getElementById("rec-instructions").value = existingRecipe.instructions;

        for (let recipeIngredient of existingRecipe.ingredients){
            addRecipeIngredientRow(
                recipeIngredient.ingredientId,
                recipeIngredient.quantity,
                recipeIngredient.unit
            );
        }
    } else {
        //sets a default title when creating a new recipe
        formTitle.textContent = "Add Recipe";
    }
}

//save new or updated recipe to localStorage
function handleRecipeSubmit(e){
    e.preventDefault();

    const recipeName = document.getElementById("rec-name").value.trim();
    const imageUrl = document.getElementById("rec-image").value.trim();
    const instructions = document.getElementById("rec-instructions").value.trim();

    let recipeIngredients = [];
    const ingredientRows = document.querySelectorAll(".recipe-ing-row");

    for (let row of ingredientRows){
        const ingredientId = row.querySelector(".rec-ing-id").value;
        let quantity = parseFloat(row.querySelector(".rec-ing-qty").value) || 0;
        if (quantity < 0) quantity = 0;
        const unit = row.querySelector(".rec-ing-unit").value;

        recipeIngredients.push({
            ingredientId: ingredientId,
            quantity: quantity,
            unit: unit
        });
    }

    let recipes = getRecipes();

    if (editingId){
        recipes = recipes.map(recipe => {
            if (recipe.id === editingId){
                return {
                    ...recipe,
                    name: recipeName,
                    imageUrl: imageUrl,
                    instructions: instructions,
                    ingredients: recipeIngredients
                };
            }
            return recipe;
        });
        showFlash("Recipe updated!");
    } else {
        const newRecipe = {
            id: generateID(),
            name: recipeName,
            imageUrl: imageUrl,
            instructions: instructions,
            ingredients: recipeIngredients
        };
        recipes.push(newRecipe);
        showFlash("Recipe created!");
    }

    saveRecipes(recipes);
    navigateTo("recipes");
}
//render the recipe detail page with optional image, scale buttons, and stock check
function renderRecipeDetail(id){
    const detailContainer = document.getElementById("recipe-detail-container");
    const recipe = getRecipeById(id);
    detailContainer.textContent = "";

    if (!recipe){
        const missingMessage = document.createElement("p");
        missingMessage.textContent = "Recipe not found.";
        detailContainer.appendChild(missingMessage);
        return;
    }

    const backButton = document.createElement("button");
    backButton.textContent = "← Back to Recipes";
    backButton.className = "btn btn-secondary";
    backButton.addEventListener("click", () => {
        navigateTo("recipes");
    });
    detailContainer.appendChild(backButton);

    const titleHeading = document.createElement("h2");
    titleHeading.textContent = recipe.name;
    detailContainer.appendChild(titleHeading);

    //display image only if optional imageUrl is provided
    if (recipe.imageUrl){
        const recipeImage = document.createElement("img");
        recipeImage.className = "recipe-img";
        recipeImage.src = recipe.imageUrl;
        recipeImage.alt = recipe.name;
        detailContainer.appendChild(recipeImage);
    }

    //scale buttons (0.5x, 1x, 2x) that re-render scaled ingredient amounts
    const scaleContainer = document.createElement("div");
    const scaleLabel = document.createElement("strong");
    scaleLabel.textContent = "Scale Recipe: ";
    scaleContainer.appendChild(scaleLabel);

    const scaleOptions = [
        { label: "½×", value: 0.5 },
        { label: "1×", value: 1 },
        { label: "2×", value: 2 }
    ];
    //create scale obuttons and re-render when clicked
    for (let option of scaleOptions){
        const scaleButton = document.createElement("button");
        scaleButton.textContent = option.label;
        scaleButton.className = currentRecipeScale === option.value ? "btn btn-active" : "btn btn-secondary";
        scaleButton.addEventListener("click", () => {
            currentRecipeScale = option.value;
            renderRecipeDetail(id);
        });
        scaleContainer.appendChild(scaleButton);
    }
    detailContainer.appendChild(scaleContainer);
//build the scaled ingredient list and compare against pantry stock
    const ingredientsHeading = document.createElement("h3");
    ingredientsHeading.textContent = "Ingredients Needed";
    detailContainer.appendChild(ingredientsHeading);

    const ingredientList = document.createElement("ul");

    for (let recipeIngredient of recipe.ingredients){
        const listItem = document.createElement("li");
        const pantryItem = getIngredientById(recipeIngredient.ingredientId);
        const scaledAmount = recipeIngredient.quantity * currentRecipeScale;

        //format the scales recipe with while numbers or fractions
        const neededDisplay = recipeIngredient.unit === "unit"
            ? Math.round(scaledAmount)
            : formatQuantity(scaledAmount);
        const neededUnitLabel = pluralizeUnit(recipeIngredient.unit, scaledAmount);
        const neededText = `${neededDisplay} ${neededUnitLabel}`;

        //flag if the ingredient was deleted ot missing from pantry
        if (!pantryItem){
            listItem.textContent = `Missing Pantry Item — need ${neededText} (have 0)`;
            listItem.classList.add("low-stock");
        } else {
            //convert scaled requirement into pantry's stored unit to chek for avaliability
            const convertedNeeded = convertUnit(scaledAmount, recipeIngredient.unit, pantryItem.unit);
            const isShort = convertedNeeded === null || pantryItem.quantity < convertedNeeded;

            const availableDisplay = pantryItem.type === "discrete"
                ? Math.round(pantryItem.quantity)
                : formatQuantity(pantryItem.quantity);
            const availableUnitLabel = pluralizeUnit(pantryItem.unit, pantryItem.quantity);

            //highlight needed amount in red if stock is insufficient or units conflict
            const needSpan = document.createElement("span");
            needSpan.textContent = `${pantryItem.name}: ${neededText}`;
            if (isShort){
                needSpan.classList.add("low-stock");
            }

            const haveSpan = document.createElement("span");
            const unitWarning = convertedNeeded === null ? " - incompatible unit!" : "";
            haveSpan.textContent = ` (have ${availableDisplay} ${availableUnitLabel}${unitWarning})`;

            listItem.appendChild(needSpan);
            listItem.appendChild(haveSpan);
        }

        ingredientList.appendChild(listItem);
    }

    detailContainer.appendChild(ingredientList);

    //display recipe instructions title/oaragraph
    const instructionsHeading = document.createElement("h3");
    instructionsHeading.textContent = "Instructions";
    detailContainer.appendChild(instructionsHeading);

    const instructionsParagraph = document.createElement("p");
    instructionsParagraph.textContent = recipe.instructions;
    instructionsParagraph.style.whiteSpace = "pre-line";
    detailContainer.appendChild(instructionsParagraph);

    //create cook recipe button to deduct used amounts of ingredients from pantry
    const cookButton = document.createElement("button");
    cookButton.textContent = `Cook Recipe (${currentRecipeScale}×)`;
    cookButton.className = "btn";
    cookButton.addEventListener("click", () => {
        cookRecipe(recipe);
    });
    detailContainer.appendChild(cookButton);
}

//validate pantry stock first, then deduct scaled ingredient amounts when cooked
function cookRecipe(recipe){
    const pantry = getPantry();
    let totalDeductions = {};

    //step 1: verify every ingredient exists, has compatible units, and has enough stock
    for (let recipeIngredient of recipe.ingredients){
        const pantryItem = getIngredientById(recipeIngredient.ingredientId);

        if (!pantryItem){
            showFlash("Cannot cook: An ingredient is missing from your pantry!", true);
            return;
        }

        const scaledAmount = recipeIngredient.quantity * currentRecipeScale;
        const convertedAmount = convertUnit(scaledAmount, recipeIngredient.unit, pantryItem.unit);

        if (convertedAmount === null){
            showFlash(`Cannot cook: Incompatible units for ${pantryItem.name}.`, true);
            return;
        }

        totalDeductions[recipeIngredient.ingredientId] = (totalDeductions[recipeIngredient.ingredientId] || 0) + convertedAmount;

        if (pantryItem.quantity < totalDeductions[recipeIngredient.ingredientId]){
            showFlash(`Cannot cook: Not enough ${pantryItem.name} in pantry!`, true);
            return;
        }
    }

    //step 2: subtract verified totals and clamp at zero
    const updatedPantry = pantry.map(pantryItem => {
        if (totalDeductions[pantryItem.id] === undefined){
            return pantryItem;
        }

        let remainingQuantity = pantryItem.quantity - totalDeductions[pantryItem.id];
        if (remainingQuantity < 0) remainingQuantity = 0;

        if (pantryItem.type === "discrete"){
            remainingQuantity = Math.round(remainingQuantity);
        }

        return { ...pantryItem, quantity: remainingQuantity };
    });

    savePantry(updatedPantry);
    showFlash("Meal cooked — pantry updated!");
    renderRecipeDetail(recipe.id);
}

//attach all event listeners once the HTML document finishes loading
document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".nav-btn").forEach(button => {
        button.addEventListener("click", changeView);
    });

    //pantry buttons and form listeners
    document.getElementById("btn-add-ingredient").addEventListener("click", () => {
        navigateTo("ingredient-form");
    });
    document.getElementById("btn-cancel-ingredient").addEventListener("click", () => {
        navigateTo("ingredients");
    });
    document.getElementById("pantry-search").addEventListener("input", pantryList);
    document.getElementById("ing-type").addEventListener("change", toggleIngredientFormSections);
    document.getElementById("ing-input-mode").addEventListener("change", toggleIngredientFormSections);
    document.getElementById("ingredient-form").addEventListener("submit", handleIngredientSubmit);

    //recipe buttons and form listeners
    document.getElementById("btn-add-recipe").addEventListener("click", () => {
        navigateTo("recipe-form");
    });
    document.getElementById("btn-cancel-recipe").addEventListener("click", () => {
        navigateTo("recipes");
    });
    document.getElementById("btn-add-recipe-ing").addEventListener("click", () => {
        addRecipeIngredientRow();
    });
    document.getElementById("recipe-form").addEventListener("submit", handleRecipeSubmit);

    //start the app on the Home view
    navigateTo("home");
});
