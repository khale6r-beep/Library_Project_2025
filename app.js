// عناصر DOM
const addBookBtn = document.getElementById("addBookBtn");
const addBookModal = document.getElementById("addBookModal");
const closeBtn = document.getElementById("closeBtn");
const addBookForm = document.getElementById("addBookForm");
const bookList = document.getElementById("bookList");
const searchInput = document.getElementById("searchInput");
const modalTitle = document.getElementById("modalTitle");
const submitBtn = document.getElementById("submitBtn");
const bookCounter = document.getElementById("bookCounter");
const bookImageFile = document.getElementById("bookImageFile");
const bookFileInput = document.getElementById("bookFile");

const navItems = document.querySelectorAll(".nav-item");
const categoryChips = document.querySelectorAll(".chip");

// حالة التطبيق
let books = [];
let editId = null;        // null = إضافة، غير null = تعديل
let activeView = "all";   // all | favorites
let activeCategory = "الكل";
let searchTerm = "";
let lastAddedId = null;   // لتشغيل أنيميشن للكتاب الجديد فقط

// ========= Helpers =========

// تحويل ملف لصورة/بيانات base64 (لملفات الصورة والكتاب)
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result); // Data URL
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// حفظ الكتب في localStorage
function saveBooks() {
  localStorage.setItem("libraryBooks", JSON.stringify(books));
}

// تحميل الكتب من localStorage
function loadBooks() {
  const saved = localStorage.getItem("libraryBooks");
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      books = parsed.map((b, index) => ({
        id: b.id || `${Date.now()}-${index}`,
        title: b.title || "",
        author: b.author || "",
        category: b.category || "",
        image: b.image || "",
        isFavorite: !!b.isFavorite,
        fileData: b.fileData || null,
        fileName: b.fileName || "",
        fileType: b.fileType || "",
      }));
    } catch (e) {
      books = [];
    }
  } else {
    books = [];
  }
  updateUI();
}

// إيجاد index كتاب عن طريق id
function findBookIndexById(id) {
  return books.findIndex((b) => b.id === id);
}

// ========= فلترة + عداد =========

function getFilteredBooks() {
  let list = [...books];

  // فلترة حسب العرض (كل / مفضلة)
  if (activeView === "favorites") {
    list = list.filter((b) => b.isFavorite);
  }

  // فلترة حسب الفئة
  if (activeCategory !== "الكل") {
    list = list.filter(
      (b) => (b.category || "").trim() === activeCategory.trim()
    );
  }

  // فلترة حسب البحث
  const term = searchTerm.toLowerCase();
  if (term) {
    list = list.filter(
      (b) =>
        (b.title || "").toLowerCase().includes(term) ||
        (b.author || "").toLowerCase().includes(term) ||
        (b.category || "").toLowerCase().includes(term)
    );
  }

  return list;
}

function updateCounter(filteredCount, totalCount) {
  bookCounter.textContent = `عدد الكتب: ${filteredCount} من ${totalCount}`;
}

// ========= عرض الكتب =========

function renderBooks(list) {
  bookList.innerHTML = "";

  if (list.length === 0) {
    const msg = document.createElement("p");
    msg.textContent = "لا توجد كتب مطابقة، جرّب إضافة كتاب أو تغيير الفلاتر.";
    msg.style.marginTop = "30px";
    msg.style.color = "#777";
    bookList.appendChild(msg);
    return;
  }

  list.forEach((book) => {
    const bookItem = document.createElement("article");
    bookItem.classList.add("book-item");

    // لو هذا الكتاب هو آخر واحد مضاف → نعطيه كلاس أنيميشن
    if (book.id === lastAddedId) {
      bookItem.classList.add("new-book");
    }

    bookItem.innerHTML = `
      <button class="fav-btn ${book.isFavorite ? "active" : ""}" data-id="${
      book.id
    }" title="إضافة إلى المفضلة">
        <span>${book.isFavorite ? "★" : "☆"}</span>
      </button>
      <img src="${book.image}" alt="${book.title}" />
      <h3>${book.title}</h3>
      <p>${book.author}</p>
      <p>${book.category}</p>
      <div class="card-actions">
        <button class="view-btn" data-id="${book.id}">عرض</button>
        <button class="edit-btn" data-id="${book.id}">تعديل</button>
        <button class="delete-btn" data-id="${book.id}">حذف</button>
      </div>
    `;
    bookList.appendChild(bookItem);
  });

  // ربط أحداث المفضلة
  document.querySelectorAll(".fav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      toggleFavorite(id);
    });
  });

  // ربط أحداث التعديل
  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      openEditBook(id);
    });
  });

  // ربط أحداث الحذف
  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      deleteBook(id);
    });
  });

  // ربط زر عرض الكتاب
  document.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      viewBook(id);
    });
  });
}

function updateUI() {
  const filtered = getFilteredBooks();
  renderBooks(filtered);
  updateCounter(filtered.length, books.length);

  // بعد الأنيميشن، ننسى آخر كتاب مضاف
  if (lastAddedId !== null) {
    setTimeout(() => {
      lastAddedId = null;
    }, 600);
  }
}

// ========= عرض محتوى الكتاب =========

function viewBook(id) {
  const index = findBookIndexById(id);
  if (index === -1) return;

  const book = books[index];

  if (!book.fileData) {
    alert("لا يوجد ملف محفوظ لهذا الكتاب.");
    return;
  }

  // فتح نافذة جديدة تحتوي على IFRAME يعرض الملف
  const win = window.open("");
  if (!win) {
    alert("المتصفح منع فتح نافذة جديدة، اسمح بالنوافذ المنبثقة.");
    return;
  }

  win.document.write(`
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <title>${book.title}</title>
      </head>
      <body style="margin:0; padding:0; height:100vh; background:#f5f5f5;">
        <iframe src="${book.fileData}"
                style="border:none; width:100%; height:100%;"></iframe>
      </body>
    </html>
  `);
  win.document.close();
}

// ========= عمليات على الكتب =========

function deleteBook(id) {
  const index = findBookIndexById(id);
  if (index === -1) return;
  books.splice(index, 1);
  saveBooks();
  updateUI();
}

function toggleFavorite(id) {
  const index = findBookIndexById(id);
  if (index === -1) return;
  books[index].isFavorite = !books[index].isFavorite;
  saveBooks();
  updateUI();
}

function openEditBook(id) {
  const index = findBookIndexById(id);
  if (index === -1) return;
  const book = books[index];

  editId = id;

  document.getElementById("bookTitle").value = book.title || "";
  document.getElementById("bookAuthor").value = book.author || "";
  document.getElementById("bookCategory").value = book.category || "";

  // لا يمكن تعبئة حقل الملف مباشرة، نخليه فاضي ونحتفظ بالقديم في الذاكرة
  bookImageFile.value = "";
  bookFileInput.value = "";

  modalTitle.textContent = "تعديل كتاب";
  submitBtn.textContent = "حفظ التعديلات";
  openModal();
}

// ========= المودال =========

function openModal() {
  addBookModal.classList.add("is-visible");
}

function closeModal() {
  addBookModal.classList.remove("is-visible");
  editId = null;
}

// ========= Events =========

// فتح المودال في وضع إضافة
addBookBtn.addEventListener("click", () => {
  editId = null;
  modalTitle.textContent = "أضف كتاب جديد";
  submitBtn.textContent = "أضف الكتاب";
  addBookForm.reset();
  bookImageFile.value = "";
  bookFileInput.value = "";
  openModal();
});

// إغلاق المودال
closeBtn.addEventListener("click", closeModal);

// إغلاق المودال عند الضغط خارج المحتوى
window.addEventListener("click", (e) => {
  if (e.target === addBookModal) {
    closeModal();
  }
});

// تغيير نص اللابل عند اختيار صورة الكتاب
if (bookImageFile) {
  const imgLabelSpan = document.querySelector(".file-input-label.image-label");
  bookImageFile.addEventListener("change", () => {
    if (!imgLabelSpan) return;
    if (bookImageFile.files && bookImageFile.files[0]) {
      imgLabelSpan.textContent = `تم اختيار: ${bookImageFile.files[0].name}`;
    } else {
      imgLabelSpan.textContent = "اختر صورة من جهازك";
    }
  });
}

// تغيير نص اللابل عند اختيار ملف الكتاب
if (bookFileInput) {
  const fileLabelSpan = document.querySelector(".file-input-label.book-file-label");
  bookFileInput.addEventListener("change", () => {
    if (!fileLabelSpan) return;
    if (bookFileInput.files && bookFileInput.files[0]) {
      fileLabelSpan.textContent = `تم اختيار: ${bookFileInput.files[0].name}`;
    } else {
      fileLabelSpan.textContent = "اختر ملف الكتاب";
    }
  });
}

// إرسال نموذج إضافة / تعديل
addBookForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("bookTitle").value.trim();
  const author = document.getElementById("bookAuthor").value.trim();
  const category = document.getElementById("bookCategory").value.trim();
  const imageFile = bookImageFile.files[0];
  const bookFile = bookFileInput.files[0];

  if (!title || !author || !category) {
    alert("رجاءً عبّي كل الحقول المطلوبة.");
    return;
  }

  let existingBook = null;
  if (editId !== null) {
    const idx = findBookIndexById(editId);
    if (idx !== -1) {
      existingBook = books[idx];
    }
  }

  // صورة الكتاب
  let imageData = "";
  if (imageFile) {
    imageData = await fileToDataUrl(imageFile);
  } else if (existingBook) {
    imageData = existingBook.image;
  } else {
    alert("من فضلك اختر صورة للكتاب.");
    return;
  }

  // ملف الكتاب نفسه
  let fileData = null;
  let fileName = "";
  let fileType = "";
  if (bookFile) {
    fileData = await fileToDataUrl(bookFile);
    fileName = bookFile.name;
    fileType = bookFile.type;
  } else if (existingBook) {
    fileData = existingBook.fileData;
    fileName = existingBook.fileName;
    fileType = existingBook.fileType;
  } // لو إضافة جديدة بدون ملف كتاب نسمح، بس زر "عرض" ما رح يفتح شيء

  const id = editId || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const isFavorite = existingBook ? existingBook.isFavorite : false;

  const newBook = {
    id,
    title,
    author,
    category,
    image: imageData,
    isFavorite,
    fileData,
    fileName,
    fileType,
  };

  if (editId !== null) {
    const index = findBookIndexById(editId);
    if (index !== -1) {
      books[index] = newBook;
    }
  } else {
    books.push(newBook);
    lastAddedId = id;   // لتفعيل أنيميشن الكرت الجديد
  }

  saveBooks();
  addBookForm.reset();
  bookImageFile.value = "";
  bookFileInput.value = "";
  editId = null;
  closeModal();
  updateUI();
});

// البحث الحي
if (searchInput) {
  searchInput.addEventListener("input", function () {
    searchTerm = this.value;
    updateUI();
  });
}

// التنقل بين "كل الكتب" و "المفضلة" من السايدبار
navItems.forEach((item) => {
  item.addEventListener("click", () => {
    navItems.forEach((i) => i.classList.remove("active"));
    item.classList.add("active");

    const view = item.dataset.view;
    activeView = view === "favorites" ? "favorites" : "all";
    updateUI();
  });
});

// فلترة حسب الفئة من الشيبس
categoryChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    categoryChips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    activeCategory = chip.dataset.category || "الكل";
    updateUI();
  });
});

// تحميل البيانات عند فتح الصفحة
loadBooks();

