document.addEventListener('DOMContentLoaded', () => {
    const navItems = document.querySelectorAll('.nav-item');
    const incomeForm = document.getElementById('income-form');
    const expenseForm = document.getElementById('expense-form');
    const categoryForm = document.getElementById('category-form');
    
    // --- TEMPORARY DATA STORAGE (CLIENT-SIDE) ---
    // Data default digunakan jika Local Storage kosong saat pertama kali loading.
    let categories = [
        { name: 'Gaji', type: 'income' },
        { name: 'Belanja', type: 'expense' },
        { name: 'Bonus', type: 'income' },
        { name: 'Hiburan', type: 'expense' },
        { name: 'Transportasi', type: 'expense' },
        { name: 'Penjualan Produk', type: 'income' },
    ];
    let transactions = []; 

    // --- UTILITY FUNCTIONS ---

    // FUNGSI BARU: Menyimpan data ke Local Storage
    const saveData = () => {
        try {
            // Menyimpan array menjadi JSON string
            localStorage.setItem('keuankuTransactions', JSON.stringify(transactions));
            localStorage.setItem('keuankuCategories', JSON.stringify(categories));
        } catch (e) {
            console.error('Gagal menyimpan data ke Local Storage', e);
        }
    };

    // FUNGSI BARU: Memuat data dari Local Storage
    const loadData = () => {
        try {
            const storedTransactions = localStorage.getItem('keuankuTransactions');
            const storedCategories = localStorage.getItem('keuankuCategories');

            if (storedTransactions) {
                // Mengubah JSON string kembali menjadi array JavaScript
                transactions = JSON.parse(storedTransactions);
            }
            if (storedCategories) {
                // Menimpa data default categories dengan data yang tersimpan
                categories = JSON.parse(storedCategories);
            }
        } catch (e) {
            console.error('Gagal memuat data dari Local Storage', e);
        }
    };


    // Fungsi formatRupiah: Menggunakan simbol minus (-) untuk nilai negatif/defisit
    const formatRupiah = (number) => {
        const absoluteNumber = Math.abs(number);
        const formatted = new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(absoluteNumber);
        
        if (number < 0) {
            return `- ${formatted}`;
        }
        
        return formatted;
    };
    
    // Fungsi formatDate: Menampilkan tanggal, jam, dan menit
    const formatDate = (dateString) => {
        const date = new Date(dateString); 
        
        const options = { 
            day: '2-digit', 
            month: 'short', 
            year: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit', 
            hour12: false 
        };
        return dateString && date instanceof Date && !isNaN(date) ? date.toLocaleDateString('id-ID', options) : 'Tanggal Invalid'; 
    };

    // --- RENDER FUNCTIONS ---
    
    // 1. Render Summary Cards (Dashboard)
    const renderSummary = () => {
        const totalIncome = transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const totalExpense = transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
            
        const finalBalance = totalIncome - totalExpense; 

        document.getElementById('total-income').textContent = formatRupiah(totalIncome);
        document.getElementById('total-expense').textContent = formatRupiah(totalExpense);
        document.getElementById('final-balance').textContent = formatRupiah(finalBalance); 
    };
    
    // 2. Render Transaction Table (Dashboard)
    const renderTransactionTable = () => {
        const tableBody = document.getElementById('transaction-list-body');
        tableBody.innerHTML = ''; 
        
        const sortedTransactions = transactions
            .map((t, index) => ({...t, originalIndex: index})) 
            .sort((a, b) => new Date(b.date) - new Date(a.date));
            
        const recentTransactions = sortedTransactions.slice(0, 5); 

        if (recentTransactions.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #6c757d; padding: 20px;">Belum ada transaksi yang tercatat.</td></tr>';
            return;
        }

        recentTransactions.forEach(t => {
            const row = tableBody.insertRow();
            const isIncome = t.type === 'income';
            const amountClass = isIncome ? 'amount-income' : 'amount-expense';
            const tagClass = isIncome ? 'tag-income' : 'tag-expense';
            const sign = isIncome ? '+' : '-';
            
            row.innerHTML = `
                <td>${formatDate(t.date)}</td>
                <td><span class="tag ${tagClass}">${t.category}</span></td>
                <td>${t.description}</td>
                <td class="text-right ${amountClass}">${sign} ${formatRupiah(Math.abs(t.amount))}</td>
                <td>
                    <button class="action-button delete-trans" data-index="${t.originalIndex}">Hapus</button>
                </td>
            `;
        });
        
        document.querySelectorAll('.delete-trans').forEach(button => {
            button.addEventListener('click', (e) => {
                const index = parseInt(e.target.getAttribute('data-index'));
                handleDeleteTransaction(index);
            });
        });
    };
    
    // FUNGSI UNTUK MENGHAPUS TRANSAKSI
    const handleDeleteTransaction = (index) => {
        const transaction = transactions[index];
        const confirmation = confirm(`Yakin ingin menghapus transaksi: "${transaction.description}" senilai ${formatRupiah(Math.abs(transaction.amount))}?`);
        
        if (confirmation) {
            transactions.splice(index, 1);
            alert('Transaksi berhasil dihapus!');
            
            saveData(); // <--- SIMPAN DATA SETELAH HAPUS
            
            renderSummary();
            renderTransactionTable();
            renderReportSelect(); 
        }
    };
    
    // 3. Render Category Select Options (untuk Form Input)
    const renderCategoryOptions = () => {
        const incomeSelect = document.getElementById('income-category');
        const expenseSelect = document.getElementById('expense-category');
        
        const defaultIncomeOption = incomeSelect.querySelector('option[disabled]');
        const defaultExpenseOption = expenseSelect.querySelector('option[disabled]');
        
        incomeSelect.innerHTML = '';
        expenseSelect.innerHTML = '';
        
        incomeSelect.appendChild(defaultIncomeOption.cloneNode(true));
        expenseSelect.appendChild(defaultExpenseOption.cloneNode(true));
        
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.name;
            option.textContent = cat.name;
            
            if (cat.type === 'income') {
                incomeSelect.appendChild(option);
            } else if (cat.type === 'expense') {
                expenseSelect.appendChild(option);
            }
        });
    };
    
    // 4. Render Category Table (Halaman Kategori)
    const renderCategoryTable = () => {
        const tableBody = document.getElementById('category-list-body');
        tableBody.innerHTML = ''; 

        if (categories.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center;">Belum ada kategori yang ditambahkan.</td></tr>';
            return;
        }

        categories.forEach((cat, index) => {
            const row = tableBody.insertRow();
            const typeClass = `category-type-${cat.type}`;
            const typeLabel = cat.type === 'income' ? 'Pendapatan' : 'Pengeluaran';

            row.innerHTML = `
                <td>${cat.name}</td>
                <td class="${typeClass}">${typeLabel}</td>
                <td>
                    <button class="action-button delete-btn" data-index="${index}">Hapus</button>
                </td>
            `;
        });
        
        document.querySelectorAll('.delete-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const index = parseInt(e.target.getAttribute('data-index'));
                handleDeleteCategory(index);
            });
        });
    };

    const handleDeleteCategory = (index) => {
        if (confirm(`Yakin ingin menghapus kategori "${categories[index].name}"? Transaksi terkait mungkin terpengaruh.`)) {
            categories.splice(index, 1);
            alert('Kategori berhasil dihapus!');
            
            saveData(); // <--- SIMPAN DATA SETELAH HAPUS
            
            renderCategoryTable();
            renderCategoryOptions();
        }
    };
    
    // 5. Render Opsi Pilih Bulan untuk Laporan
    const renderReportSelect = () => {
        const select = document.getElementById('report-month-select');
        
        const newSelect = select.cloneNode(true);
        select.replaceWith(newSelect); 
        newSelect.innerHTML = '<option value="" disabled selected>Pilih Bulan</option>';
        
        const months = [...new Set(transactions.map(t => t.date.substring(0, 7)))]
            .sort() 
            .reverse();

        months.forEach(monthYear => {
            const [year, month] = monthYear.split('-');
            const date = new Date(year, month - 1); 
            const monthName = date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long' });
            
            const option = document.createElement('option');
            option.value = monthYear; 
            option.textContent = monthName; 
            newSelect.appendChild(option);
        });
        
        newSelect.addEventListener('change', (e) => {
            const selectedMonth = e.target.value;
            renderMonthlyReport(selectedMonth);
        });

        if (transactions.length === 0) {
            document.getElementById('monthly-summary').style.display = 'none';
        }
    };
    
    // FUNGSI BARU: Render Ringkasan Pengeluaran per Kategori (Hanya Tabel)
    const renderExpenseSummaryTable = (expenseByCategory) => {
        const reportContainer = document.getElementById('expense-category-summary-container');
        let htmlContent = '';
        
        // 1. Tabel Detail Pengeluaran per Kategori
        htmlContent += `
            <table class="transaction-table" id="expense-category-table">
                <thead>
                    <tr>
                        <th>Kategori</th>
                        <th class="text-right">Total Nominal</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        const categoriesData = Object.entries(expenseByCategory).sort((a, b) => b[1] - a[1]); 
        
        if (categoriesData.length === 0) {
            htmlContent += '<tr><td colspan="2" style="text-align: center; color: #6c757d;">Tidak ada pengeluaran di bulan ini.</td></tr>';
        } else {
            categoriesData.forEach(([category, amount]) => {
                htmlContent += `
                    <tr>
                        <td>${category}</td>
                        <td class="text-right">${formatRupiah(amount)}</td>
                    </tr>
                `;
            });
        }
        
        htmlContent += '</tbody></table>';
        
        reportContainer.innerHTML = htmlContent;
    };


    // 6. Render Laporan Bulanan (Fokus ke Tabular)
    const renderMonthlyReport = (monthYear) => {
        const monthlySummarySection = document.getElementById('monthly-summary');
        const reportTitle = document.querySelector('#report-page .page-title');
        const reportContainer = document.getElementById('expense-category-summary-container');

        if (!monthYear || transactions.length === 0) {
            monthlySummarySection.style.display = 'none';
            reportTitle.textContent = 'Laporan Keuangan Bulanan';
            reportContainer.innerHTML = '<p style="text-align: center; color: #6c757d;">Pilih bulan untuk melihat ringkasan pengeluaran.</p>';
            return;
        }

        const filteredTransactions = transactions.filter(t => t.date.startsWith(monthYear));

        const monthlyIncome = filteredTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const monthlyExpense = filteredTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
            
        const netBalance = monthlyIncome - monthlyExpense; 

        document.getElementById('report-total-income').textContent = formatRupiah(monthlyIncome);
        document.getElementById('report-total-expense').textContent = formatRupiah(monthlyExpense);
        document.getElementById('report-net-balance').textContent = formatRupiah(netBalance); 
        
        const [year, month] = monthYear.split('-');
        const date = new Date(year, month - 1);
        const monthName = date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long' });
        reportTitle.textContent = `Laporan Keuangan Bulan ${monthName}`;

        const expenseByCategory = filteredTransactions
            .filter(t => t.type === 'expense')
            .reduce((acc, t) => {
                const category = t.category;
                const amount = Math.abs(t.amount);
                acc[category] = (acc[category] || 0) + amount;
                return acc;
            }, {});

        renderExpenseSummaryTable(expenseByCategory);

        if (monthlyIncome === 0 && monthlyExpense === 0) {
            monthlySummarySection.style.display = 'none';
            reportContainer.innerHTML = '<p style="text-align: center; color: #6c757d;">Tidak ada data transaksi untuk bulan yang dipilih.</p>';
            return;
        }

        monthlySummarySection.style.display = 'flex'; 
    };

    // --- NAVIGATION LOGIC ---
    
    const contentPages = document.querySelectorAll('.content-area > div:not(#dashboard-title)');
    const dashboardTitle = document.getElementById('dashboard-title');
    
    const navigateTo = (targetId, navItem) => {
        navItems.forEach(nav => nav.classList.remove('active'));
        if (navItem) navItem.classList.add('active');

        contentPages.forEach(page => page.classList.add('hidden'));

        const targetPage = document.getElementById(targetId);
        if (targetPage) {
            targetPage.classList.remove('hidden');
        }

        if (targetId === 'dashboard-content') {
            dashboardTitle.classList.remove('hidden');
            renderSummary();
            renderTransactionTable();
        } else {
            dashboardTitle.classList.add('hidden');
            
            if (targetId === 'category-page') {
                renderCategoryTable();
            }
            if (targetId === 'income-page' || targetId === 'expense-page') {
                renderCategoryOptions();
            }
            if (targetId === 'report-page') { 
                renderReportSelect();
                document.getElementById('monthly-summary').style.display = 'none';
                document.getElementById('expense-category-summary-container').innerHTML = '<p style="text-align: center; color: #6c757d;">Pilih bulan untuk melihat ringkasan pengeluaran.</p>';
            }
        }
    };
    
    // Event listener untuk sidebar navigation
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = item.getAttribute('data-target');
            navigateTo(targetId, item);
        });
    });

    // --- FORM SUBMISSION LOGIC ---
    
    // 1. Form Input Pendapatan
    if (incomeForm) {
        incomeForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            // LOGIKA PENCATATAN WAKTU REALTIME
            const inputDate = document.getElementById('income-date').value;
            const now = new Date(); 
            const transactionDateTime = new Date(inputDate);
            transactionDateTime.setHours(now.getHours());
            transactionDateTime.setMinutes(now.getMinutes());
            transactionDateTime.setSeconds(now.getSeconds());

            const newTransaction = {
                date: transactionDateTime.toISOString(), 
                category: document.getElementById('income-category').value,
                description: document.getElementById('income-description').value,
                amount: parseInt(document.getElementById('income-amount').value),
                type: 'income'
            };
            
            transactions.push(newTransaction);
            alert(`Pendapatan ${formatRupiah(newTransaction.amount)} berhasil ditambahkan!`);
            
            saveData(); // <--- SIMPAN DATA SETELAH INPUT
            
            incomeForm.reset();
            document.getElementById('income-category').value = "";
            navigateTo('dashboard-content', document.querySelector('[data-target="dashboard-content"]')); 
        });
    }
    
    // 2. Form Input Pengeluaran
    if (expenseForm) {
        expenseForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            // LOGIKA PENCATATAN WAKTU REALTIME
            const inputDate = document.getElementById('expense-date').value;
            const now = new Date(); 
            const transactionDateTime = new Date(inputDate);
            transactionDateTime.setHours(now.getHours());
            transactionDateTime.setMinutes(now.getMinutes());
            transactionDateTime.setSeconds(now.getSeconds());

            const newTransaction = {
                date: transactionDateTime.toISOString(), 
                category: document.getElementById('expense-category').value,
                description: document.getElementById('expense-description').value,
                amount: -parseInt(document.getElementById('expense-amount').value), 
                type: 'expense'
            };
            
            transactions.push(newTransaction);
            alert(`Pengeluaran ${formatRupiah(Math.abs(newTransaction.amount))} berhasil ditambahkan!`);
            
            saveData(); // <--- SIMPAN DATA SETELAH INPUT
            
            expenseForm.reset();
            document.getElementById('expense-category').value = "";
            navigateTo('dashboard-content', document.querySelector('[data-target="dashboard-content"]'));
        });
    }

    // 3. Form Input Kategori
    if (categoryForm) {
        categoryForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const newCategory = {
                name: document.getElementById('new-category-name').value,
                type: document.getElementById('new-category-type').value
            };
            
            if(categories.some(cat => cat.name.toLowerCase() === newCategory.name.toLowerCase())) {
                 alert('Kategori ini sudah ada!');
                 return;
            }

            categories.push(newCategory);
            alert(`Kategori "${newCategory.name}" (${newCategory.type}) berhasil ditambahkan!`);
            
            saveData(); // <--- SIMPAN DATA SETELAH INPUT
            
            categoryForm.reset();
            document.getElementById('new-category-type').value = "";
            
            renderCategoryTable(); 
            renderCategoryOptions(); 
        });
    }
    
    // --- INITIAL LOAD ---
    loadData(); // <--- MUAT DATA LAMA SAAT APLIKASI DIMULAI
    navigateTo('dashboard-content', document.querySelector('[data-target="dashboard-content"]'));
});vvv