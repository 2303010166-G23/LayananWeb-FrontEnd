document.addEventListener('DOMContentLoaded', function() {
    const API_URL = 'api.php';

    const confirmOverlay = document.getElementById('confirmOverlay');
    const confirmMessage = document.getElementById('confirmMessage');
    const confirmYes = document.getElementById('confirmYes');
    const confirmNo = document.getElementById('confirmNo');

    function showConfirmDialog(message) {
        return new Promise(resolve => {
            confirmMessage.textContent = message;
            confirmOverlay.classList.add('visible');

            function cleanup(result) {
                confirmOverlay.classList.remove('visible');
                confirmYes.removeEventListener('click', onYes);
                confirmNo.removeEventListener('click', onNo);
                resolve(result);
            }

            function onYes() { cleanup(true); }
            function onNo() { cleanup(false); }

            confirmYes.addEventListener('click', onYes);
            confirmNo.addEventListener('click', onNo);
        });
    }

    const adminMenu = document.getElementById('adminMenu');
    const adminProfileBtn = document.getElementById('adminProfileBtn');
    const adminChangePwdBtn = document.getElementById('adminChangePwdBtn');
    const adminSettingsBtn = document.getElementById('adminSettingsBtn');
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');

    function closeAdminMenu() { adminMenu.classList.remove('visible'); }

    document.querySelectorAll('.page-header .user-badge').forEach(badge => {
        badge.style.cursor = 'pointer';
        badge.addEventListener('click', function(e) {
            e.stopPropagation();
            const rect = badge.getBoundingClientRect();
            adminMenu.style.top = (rect.bottom + 8) + 'px';
            const menuWidth = adminMenu.offsetWidth || 220;
            adminMenu.style.left = (rect.right - menuWidth) + 'px';
            adminMenu.classList.toggle('visible');
        });
    });

    document.addEventListener('click', function() { closeAdminMenu(); });

    adminProfileBtn.addEventListener('click', function(e) {
        e.preventDefault();
        closeAdminMenu();
        openProfileModal();
    });

    adminChangePwdBtn.addEventListener('click', function(e) {
        e.preventDefault();
        closeAdminMenu();
        openPwdModal();
    });

    adminSettingsBtn.addEventListener('click', function(e) {
        e.preventDefault();
        closeAdminMenu();
        openSettingsModal();
    });

    adminLogoutBtn.addEventListener('click', function(e) {
        e.preventDefault();
        closeAdminMenu();
        showConfirmDialog('Yakin ingin keluar?').then(ok => { if (ok) showLogin(); });
    });

    const profileModal = document.getElementById('profileModal');
    const profileSave = document.getElementById('profileSave');
    const profileCancel = document.getElementById('profileCancel');

    function openProfileModal() {
        profileModal.classList.add('visible');
        document.getElementById('profileName').value = 'Admin';
        document.getElementById('profileEmail').value = 'admin@example.com';
    }

    function closeProfileModal() { profileModal.classList.remove('visible'); }
    profileCancel.addEventListener('click', closeProfileModal);
    profileSave.addEventListener('click', function() {
        alert('Profil disimpan (simulasi).');
        closeProfileModal();
    });

    const pwdModal = document.getElementById('pwdModal');
    const pwdSave = document.getElementById('pwdSave');
    const pwdCancel = document.getElementById('pwdCancel');

    function openPwdModal() { pwdModal.classList.add('visible'); }
    function closePwdModal() { pwdModal.classList.remove('visible'); }
    pwdCancel.addEventListener('click', closePwdModal);
    pwdSave.addEventListener('click', function() {
        const oldPwd = document.getElementById('oldPwd').value;
        const newPwd = document.getElementById('newPwd').value;
        const conf = document.getElementById('confirmNewPwd').value;
        if (!newPwd || newPwd !== conf) {
            alert('Password baru tidak cocok atau kosong.');
            return;
        }
        alert('Password berhasil diubah (simulasi).');
        closePwdModal();
    });

    const settingsModal = document.getElementById('settingsModal');
    const settingsSave = document.getElementById('settingsSave');
    const settingsCancel = document.getElementById('settingsCancel');

    let settings = {
        company: 'PT Wira IndoTeknik',
        theme: 'teal',
        persist: false
    };

    function loadSettings() {
        try {
            const raw = localStorage.getItem('app_settings');
            if (raw) {
                const s = JSON.parse(raw);
                settings = Object.assign(settings, s);
            }
        } catch (e) {
            // ignore parse errors
        }
        applySettingsToUI();
    }

    function saveSettingsToStorage() {
        if (settings.persist) {
            localStorage.setItem('app_settings', JSON.stringify(settings));
        } else {
            localStorage.removeItem('app_settings');
        }
    }

    function applySettingsToUI() {
        document.getElementById('settingCompany').value = settings.company;
        document.getElementById('settingTheme').value = settings.theme;
        document.getElementById('settingPersist').checked = !!settings.persist;
        const root = document.documentElement;
        const colors = {
            teal: '#0b6b6b',
            blue: '#0b5f9b',
            green: '#0b8b4f',
            purple: '#5b2b8a'
        };
        root.style.setProperty('--accent', colors[settings.theme] || colors.teal);
    }

    function openSettingsModal() {
        settingsModal.classList.add('visible');
        document.getElementById('settingCompany').value = settings.company;
        document.getElementById('settingTheme').value = settings.theme;
        document.getElementById('settingPersist').checked = !!settings.persist;
    }

    function closeSettingsModal() { settingsModal.classList.remove('visible'); }

    settingsCancel.addEventListener('click', closeSettingsModal);
    settingsSave.addEventListener('click', function() {
        settings.company = document.getElementById('settingCompany').value || settings.company;
        settings.theme = document.getElementById('settingTheme').value || settings.theme;
        settings.persist = !!document.getElementById('settingPersist').checked;
        saveSettingsToStorage();
        applySettingsToUI();
        alert('Pengaturan disimpan.');
        closeSettingsModal();
    });

    let data = {
        barangMasuk: [],
        barangKeluar: [],
        supplier: [],
        nextId: { masuk: 1, keluar: 1, supplier: 1 }
    };
    let backendAvailable = true;

    function getApiUrl(action, extraParams = '') {
        let url = `${API_URL}?action=${encodeURIComponent(action)}`;
        if (extraParams) url += `&${extraParams}`;
        return url;
    }

    async function checkJsonResponse(response) {
        const text = await response.text();
        if (!response.ok) {
            let json = null;
            try { json = JSON.parse(text); } catch (e) { }
            const message = (json && json.error) ? json.error : `Server error: ${response.status}`;
            throw new Error(message);
        }
        try {
            return JSON.parse(text);
        } catch (e) {
            throw new Error('Respons API tidak valid. Pastikan backend PHP berjalan.');
        }
    }

    async function callApi(action, method = 'GET', body = null, extraParams = '') {
        const options = { method, headers: {} };
        if (body !== null) {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(body);
        }
        const response = await fetch(getApiUrl(action, extraParams), options);
        return checkJsonResponse(response);
    }

    async function loadLocalData() {
        const response = await fetch('data.json');
        if (!response.ok) throw new Error('Data lokal tidak dapat dimuat.');
        const json = await response.json();
        if (!json || typeof json !== 'object') throw new Error('Data lokal tidak valid.');
        return json;
    }

    async function loadData() {
        try {
            data = await callApi('data');
            backendAvailable = true;
        } catch (error) {
            console.warn('Backend API unavailable:', error.message);
            try {
                data = await loadLocalData();
                backendAvailable = false;
                alert('Backend tidak tersedia. Menggunakan data demo lokal sementara.');
            } catch (localError) {
                data = {
                    barangMasuk: [],
                    barangKeluar: [],
                    supplier: [],
                    nextId: { masuk: 1, keluar: 1, supplier: 1 }
                };
                backendAvailable = false;
                alert('Tidak dapat memuat backend maupun data lokal. Aplikasi berjalan dengan data kosong.');
            }
        }
        renderAll();
    }

    async function saveEntity(action, item) {
        if (!backendAvailable) {
            alert('Backend tidak tersedia, data tidak disimpan.');
            return;
        }
        try {
            data = await callApi(action, 'POST', item);
        } catch (error) {
            alert('Gagal menyimpan data: ' + error.message);
        }
    }

    async function deleteEntity(entity, id) {
        if (!backendAvailable) {
            alert('Backend tidak tersedia, data tidak dihapus.');
            return;
        }
        try {
            data = await callApi('delete', 'POST', null, `entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`);
        } catch (error) {
            alert('Gagal menghapus data: ' + error.message);
        }
    }

    function formatDate(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr + 'T00:00:00');
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    function getToday() {
        return new Date().toISOString().split('T')[0];
    }

    const pageSections = {
        dashboard: document.getElementById('page-dashboard'),
        'barang-masuk': document.getElementById('page-barang-masuk'),
        'barang-keluar': document.getElementById('page-barang-keluar'),
        supplier: document.getElementById('page-supplier'),
        laporan: document.getElementById('page-laporan'),
        login: document.getElementById('page-login')
    };

    const navLinks = document.querySelectorAll('.sidebar-menu a');
    const logoutBtn = document.getElementById('logoutBtn');
    let currentPage = 'dashboard';
    let isLoggedIn = false;

    function showPage(pageId) {
        Object.values(pageSections).forEach(el => el.classList.remove('active'));
        if (pageSections[pageId]) {
            pageSections[pageId].classList.add('active');
        }
        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.page === pageId);
        });
        currentPage = pageId;
    }

    function showLogin() {
        isLoggedIn = false;
        document.getElementById('sidebar').style.display = 'none';
        document.querySelectorAll('.input-panel-body').forEach(el => el.classList.add('collapsed'));
        ['toggleBarangMasukForm','toggleBarangKeluarForm','toggleSupplierForm'].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.innerHTML = '<i class="fas fa-plus"></i> Tambah';
        });
        const userEl = document.getElementById('loginUsername');
        const passEl = document.getElementById('loginPassword');
        if (userEl) { userEl.value = ''; }
        if (passEl) { passEl.value = ''; }
        showPage('login');
        if (userEl) userEl.focus();
    }

    function showApp() {
        isLoggedIn = true;
        document.getElementById('sidebar').style.display = 'flex';
        showPage('dashboard');
        loadData();
    }

    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value.trim();
        if (username && password) {
            showApp();
        } else {
            alert('Mohon isi username dan password!');
        }
    });

    logoutBtn.addEventListener('click', function(e) {
        e.preventDefault();
        showConfirmDialog('Yakin ingin keluar?').then(ok => {
            if (ok) showLogin();
        });
    });

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.dataset.page;
            if (isLoggedIn && page) {
                showPage(page);
                if (page === 'laporan') renderLaporan();
                if (page === 'dashboard') renderDashboard();
            }
        });
    });

    function renderBarangMasuk() {
        const tbody = document.getElementById('barangMasukBody');
        tbody.innerHTML = data.barangMasuk.map((item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>${item.nama}</td>
                <td>${item.kode}</td>
                <td>${item.supplier}</td>
                <td>${item.satuan}</td>
                <td>${formatDate(item.tanggal)}</td>
                <td>${item.jumlah}</td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="hapusBarangMasuk(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    function renderBarangKeluar() {
        const tbody = document.getElementById('barangKeluarBody');
        tbody.innerHTML = data.barangKeluar.map((item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>${item.nama}</td>
                <td>${item.kode}</td>
                <td>${item.satuan}</td>
                <td>${formatDate(item.tanggal)}</td>
                <td>${item.jumlah}</td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="hapusBarangKeluar(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    function renderSupplier() {
        const tbody = document.getElementById('supplierBody');
        tbody.innerHTML = data.supplier.map((item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>${item.nama}</td>
                <td>${item.alamat}</td>
                <td>${item.telepon}</td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="hapusSupplier(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    function renderDashboard() {
        const totalStok = data.barangMasuk.reduce((sum, b) => sum + b.jumlah, 0) -
                          data.barangKeluar.reduce((sum, b) => sum + b.jumlah, 0);
        document.getElementById('statStok').textContent = totalStok;
        document.getElementById('statMasuk').textContent = data.barangMasuk.length;
        document.getElementById('statKeluar').textContent = data.barangKeluar.length;
        document.getElementById('statSupplier').textContent = data.supplier.length;

        const map = new Map();
        data.barangMasuk.forEach(b => {
            if (!map.has(b.kode)) map.set(b.kode, { ...b, jumlah: 0 });
            map.get(b.kode).jumlah += b.jumlah;
        });
        data.barangKeluar.forEach(b => {
            if (!map.has(b.kode)) map.set(b.kode, { ...b, jumlah: 0, supplier: '-' });
            map.get(b.kode).jumlah -= b.jumlah;
        });
        const rows = Array.from(map.values());
        const tbody = document.getElementById('ringkasanStokBody');
        tbody.innerHTML = rows.map((item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>${item.nama}</td>
                <td>${item.kode}</td>
                <td>${item.satuan || 'Unit'}</td>
                <td>${item.jumlah}</td>
            </tr>
        `).join('');
    }

    function renderLaporan() {
        const map = new Map();
        data.barangMasuk.forEach(b => {
            if (!map.has(b.kode)) map.set(b.kode, { ...b, jumlah: 0 });
            map.get(b.kode).jumlah += b.jumlah;
        });
        data.barangKeluar.forEach(b => {
            if (!map.has(b.kode)) map.set(b.kode, { ...b, jumlah: 0 });
            map.get(b.kode).jumlah -= b.jumlah;
        });
        const rows = Array.from(map.values());
        const tbody1 = document.getElementById('laporanStokBody');
        tbody1.innerHTML = rows.map((item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>${item.nama}</td>
                <td>${item.kode}</td>
                <td>${item.satuan || 'Unit'}</td>
                <td>${item.jumlah}</td>
            </tr>
        `).join('');

        const riwayat = [];
        data.barangMasuk.forEach(b => riwayat.push({ ...b, ket: 'Masuk' }));
        data.barangKeluar.forEach(b => riwayat.push({ ...b, ket: 'Keluar' }));
        riwayat.sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));

        const tbody2 = document.getElementById('laporanRiwayatBody');
        tbody2.innerHTML = riwayat.map((item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>${item.nama}</td>
                <td>${item.kode}</td>
                <td>${item.satuan || 'Unit'}</td>
                <td>${item.jumlah}</td>
                <td><span class="${item.ket === 'Masuk' ? 'badge-masuk' : 'badge-keluar'}">${item.ket}</span></td>
                <td>${formatDate(item.tanggal)}</td>
            </tr>
        `).join('');
    }

    function renderAll() {
        renderBarangMasuk();
        renderBarangKeluar();
        renderSupplier();
        renderDashboard();
        renderLaporan();
    }

    window.hapusBarangMasuk = async function(id) {
        const ok = await showConfirmDialog('Apakah ada yakin menghapus nya?');
        if (!ok) return;
        await deleteEntity('barangMasuk', id);
        renderBarangMasuk();
        renderDashboard();
        renderLaporan();
    };

    document.getElementById('toggleBarangMasukForm').addEventListener('click', function() {
        document.getElementById('barangMasukFormPanel').classList.toggle('collapsed');
        this.innerHTML = document.getElementById('barangMasukFormPanel').classList.contains('collapsed')
            ? '<i class="fas fa-plus"></i> Tambah'
            : '<i class="fas fa-minus"></i> Tutup';
    });

    document.getElementById('formBarangMasuk').addEventListener('submit', async function(e) {
        e.preventDefault();
        const newItem = {
            nama: document.getElementById('bmNama').value.trim(),
            kode: document.getElementById('bmKode').value.trim(),
            supplier: document.getElementById('bmSupplier').value.trim(),
            satuan: document.getElementById('bmSatuan').value,
            tanggal: document.getElementById('bmTanggal').value || getToday(),
            jumlah: parseInt(document.getElementById('bmJumlah').value, 10) || 1
        };
        if (!newItem.nama || !newItem.kode || !newItem.supplier) {
            alert('Mohon lengkapi data!');
            return;
        }
        await saveEntity('barangMasuk', newItem);
        this.reset();
        document.getElementById('barangMasukFormPanel').classList.add('collapsed');
        document.getElementById('toggleBarangMasukForm').innerHTML = '<i class="fas fa-plus"></i> Tambah';
        renderBarangMasuk();
        renderDashboard();
        renderLaporan();
        alert('Data barang masuk berhasil ditambahkan!');
    });

    window.hapusBarangKeluar = async function(id) {
        const ok = await showConfirmDialog('Apakah ada yakin menghapus nya?');
        if (!ok) return;
        await deleteEntity('barangKeluar', id);
        renderBarangKeluar();
        renderDashboard();
        renderLaporan();
    };

    document.getElementById('toggleBarangKeluarForm').addEventListener('click', function() {
        document.getElementById('barangKeluarFormPanel').classList.toggle('collapsed');
        this.innerHTML = document.getElementById('barangKeluarFormPanel').classList.contains('collapsed')
            ? '<i class="fas fa-plus"></i> Tambah'
            : '<i class="fas fa-minus"></i> Tutup';
    });

    document.getElementById('formBarangKeluar').addEventListener('submit', async function(e) {
        e.preventDefault();
        const newItem = {
            nama: document.getElementById('bkNama').value.trim(),
            kode: document.getElementById('bkKode').value.trim(),
            satuan: document.getElementById('bkSatuan').value,
            tanggal: document.getElementById('bkTanggal').value || getToday(),
            jumlah: parseInt(document.getElementById('bkJumlah').value, 10) || 1
        };
        if (!newItem.nama || !newItem.kode) {
            alert('Mohon lengkapi data!');
            return;
        }
        await saveEntity('barangKeluar', newItem);
        this.reset();
        document.getElementById('barangKeluarFormPanel').classList.add('collapsed');
        document.getElementById('toggleBarangKeluarForm').innerHTML = '<i class="fas fa-plus"></i> Tambah';
        renderBarangKeluar();
        renderDashboard();
        renderLaporan();
        alert('Data barang keluar berhasil ditambahkan!');
    });

    document.getElementById('toggleSupplierForm').addEventListener('click', function() {
        document.getElementById('supplierFormPanel').classList.toggle('collapsed');
        this.innerHTML = document.getElementById('supplierFormPanel').classList.contains('collapsed')
            ? '<i class="fas fa-plus"></i> Tambah'
            : '<i class="fas fa-minus"></i> Tutup';
    });

    document.getElementById('formSupplier').addEventListener('submit', async function(e) {
        e.preventDefault();
        const newItem = {
            nama: document.getElementById('supNama').value.trim(),
            alamat: document.getElementById('supAlamat').value.trim(),
            telepon: document.getElementById('supTelepon').value.trim()
        };
        if (!newItem.nama || !newItem.alamat || !newItem.telepon) {
            alert('Mohon lengkapi data!');
            return;
        }
        await saveEntity('supplier', newItem);
        this.reset();
        document.getElementById('supplierFormPanel').classList.add('collapsed');
        document.getElementById('toggleSupplierForm').innerHTML = '<i class="fas fa-plus"></i> Tambah';
        renderSupplier();
        renderDashboard();
        alert('Supplier berhasil ditambahkan!');
    });

    window.hapusSupplier = async function(id) {
        const ok = await showConfirmDialog('Apakah ada yakin menghapus nya?');
        if (!ok) return;
        await deleteEntity('supplier', id);
        renderSupplier();
        renderDashboard();
    };

    document.getElementById('filterLaporanBtn').addEventListener('click', function() {
        renderLaporan();
        alert('Filter diterapkan (data tetap ditampilkan semua untuk demo)');
    });

    document.getElementById('exportPdfBtn').addEventListener('click', function() {
        alert('Fitur Export PDF: Data laporan akan diekspor ke PDF.\n(Fungsi ini dapat diintegrasikan dengan library seperti jsPDF atau print-to-PDF browser)');
        window.print();
    });

    document.getElementById('bmTanggal').value = getToday();
    document.getElementById('bkTanggal').value = getToday();

    loadSettings();
    showLogin();
});
