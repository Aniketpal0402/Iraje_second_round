
const API = "https://dummyjson.com";

let products = [];
let currentPage = 1;
let totalProducts = 0;
const limit = 10;

let searchTerm = "";
let selectedCategory = "";

// HTML Elements
const searchInput = document.getElementById("searchInput");
const categorySelect = document.getElementById("categorySelect");
const searchBtn = document.getElementById("searchBtn");

const productContainer = document.getElementById("productContainer");
const message = document.getElementById("message");

const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const pageNumber = document.getElementById("pageNumber");

const modal = document.getElementById("productModal");
const productDetails = document.getElementById("productDetails");
const closeModal = document.getElementById("closeModal");


// 1. GET PRODUCTS
async function getProducts() {

    message.innerText = "Loading...";
    productContainer.innerHTML = "";

    try {

        let skip = (currentPage - 1) * limit;

        let url = "";

        if (searchTerm) {

            url = `${API}/products/search?q=${encodeURIComponent(searchTerm)}&limit=${limit}&skip=${skip}`;

        }
        else if (selectedCategory) {

            url = `${API}/products/category/${encodeURIComponent(selectedCategory)}?limit=${limit}&skip=${skip}`;

        }
        else {

            url = `${API}/products?limit=${limit}&skip=${skip}`;

        }

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        products = data.products;
        totalProducts = data.total;

        message.innerText = "";

        displayProducts();

        updatePagination();

    }
    catch (error) {

        message.innerText =
            "Something went wrong. Please try again.";

        console.log(error);

        prevBtn.disabled = true;
        nextBtn.disabled = true;

    }

}


// 2. DISPLAY PRODUCTS
function displayProducts() {

    productContainer.innerHTML = "";

    if (products.length === 0) {

        message.innerText = "No products found";

        return;

    }

    products.forEach((product) => {

        // Discount calculation
        let discountedPrice =
            product.price -
            (product.price * product.discountPercentage / 100);

        discountedPrice = discountedPrice.toFixed(2);

        // Stock condition
        let stockMessage = "";

        if (product.stock < 10) {

            stockMessage = `
                <p class="stock-warning">
                    Only ${product.stock} left!
                </p>
            `;

        }

        // Create card
        const card = document.createElement("div");

        card.className = "card";

        card.innerHTML = `

            <img src="${product.thumbnail}" alt="${product.title}">

            <h3>${product.title}</h3>

            <p>Rating: ⭐ ${product.rating}</p>

            <p class="old-price">
                $${product.price.toFixed(2)}
            </p>

            <p class="new-price">
                $${discountedPrice}
            </p>

            ${stockMessage}

        `;

        // Click card to show details
        card.addEventListener("click", function() {

            getProductDetails(product.id);

        });

        productContainer.appendChild(card);

    });

}


// 3. SEARCH PRODUCTS
async function searchProducts() {

    searchTerm = searchInput.value.trim();

    selectedCategory = "";

    categorySelect.value = "";

    currentPage = 1;

    getProducts();

}


// Search button click
searchBtn.addEventListener("click", searchProducts);


// Search using Enter key
searchInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {

        searchProducts();

    }

});


// 4. GET CATEGORIES
async function getCategories() {

    try {

        const response = await fetch(
            `${API}/products/category-list`
        );

        if (!response.ok) {
            throw new Error("Failed to fetch categories");
        }

        const categories = await response.json();

        categories.forEach((category) => {

            const option = document.createElement("option");

            option.value = category;

            option.innerText = category;

            categorySelect.appendChild(option);

        });

    }
    catch (error) {

        console.log(error);

    }

}


// Category selection
categorySelect.addEventListener("change", function() {

    selectedCategory = categorySelect.value;

    searchTerm = "";

    searchInput.value = "";

    currentPage = 1;

    getProducts();

});


// 5. PAGINATION
function updatePagination() {

    pageNumber.innerText = `Page ${currentPage}`;

    // Disable previous on first page
    prevBtn.disabled = currentPage === 1;

    // Disable next on last page
    nextBtn.disabled =
        currentPage * limit >= totalProducts;

}


// Next button
nextBtn.addEventListener("click", function() {

    if (currentPage * limit < totalProducts) {

        currentPage++;

        getProducts();

    }

});


// Previous button
prevBtn.addEventListener("click", function() {

    if (currentPage > 1) {

        currentPage--;

        getProducts();

    }

});


// 6. PRODUCT DETAILS
async function getProductDetails(id) {

    modal.style.display = "flex";

    productDetails.innerHTML = "Loading product details...";

    try {

        const response = await fetch(`${API}/products/${id}`);

        if (!response.ok) {
            throw new Error("Product details not found");
        }

        const product = await response.json();

        const discountedPrice = (
            product.price -
            (product.price * product.discountPercentage / 100)
        ).toFixed(2);

        productDetails.innerHTML = `

            <img src="${product.thumbnail}" alt="${product.title}">

            <h2>${product.title}</h2>

            <p>Description: ${product.description}</p>

            <p>Original Price:
                <del>$${product.price.toFixed(2)}</del>
            </p>

            <p>Discounted Price: $${discountedPrice}</p>

            <p>Discount: ${product.discountPercentage}%</p>

            <p>Rating: ⭐ ${product.rating}</p>

            <p>Stock: ${product.stock}</p>

            <p>Category: ${product.category}</p>

            <p>Brand: ${product.brand || "Not available"}</p>

        `;

    }
    catch (error) {

        productDetails.innerText =
            "Unable to load product details.";

        console.log(error);

    }

}


// 7. CLOSE PRODUCT POPUP
closeModal.addEventListener("click", function() {

    modal.style.display = "none";

});


// Close popup when clicking outside
modal.addEventListener("click", function(event) {

    if (event.target === modal) {

        modal.style.display = "none";

    }

});


// 8. INITIALIZE APPLICATION
getCategories();

getProducts();
