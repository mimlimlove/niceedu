// NICE News Hub - JavaScript Logic (Refined)
document.addEventListener('DOMContentLoaded', () => {
    // 로그인 체크
    const user = JSON.parse(localStorage.getItem('nice_user'));
    if (!user) {
        window.location.href = '/login.html';
        return;
    }

    // 사용자 정보 표시
    document.getElementById('user-display').innerText = user.name;
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('nice_user');
        window.location.href = '/login.html';
    });

    const navItems = document.querySelectorAll('.nav-item');
    const newsGrid = document.getElementById('news-grid');
    const loadingState = document.getElementById('loading');
    const errorState = document.getElementById('error');
    const retryBtn = document.getElementById('retry-btn');
    
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const refreshBtn = document.getElementById('refresh-btn');
    const excelBtn = document.getElementById('excel-btn');
    const weatherList = document.getElementById('weather-list'); 

    // 섹션 관리
    const newsSection = document.getElementById('news-section');
    const companySection = document.getElementById('company-section');
    const corpCodeInput = document.getElementById('corp-code-input');
    const corpSearchBtn = document.getElementById('corp-search-btn');
    const companyResult = document.getElementById('company-result');
    
    let currentKeyword = '나이스평가정보';
    let currentNewsItems = [];
    let autoRefreshInterval;
    let currentTab = 'news';

    // 아이콘 초기화
    lucide.createIcons();

    // 탭 및 카테고리 전환
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            const tab = item.dataset.tab;
            if (tab === 'company') {
                currentTab = 'company';
                newsSection.classList.add('hidden');
                companySection.classList.remove('hidden');
                loadingState.classList.add('hidden');
                errorState.classList.add('hidden');
            } else {
                currentTab = 'news';
                companySection.classList.add('hidden');
                newsSection.classList.remove('hidden');
                currentKeyword = item.dataset.keyword;
                searchInput.value = ''; 
                fetchNews();
            }
        });
    });

    // 검색 상태 관리
    function showState(state) {
        loadingState.classList.add('hidden');
        errorState.classList.add('hidden');
        
        if (currentTab === 'news') {
            newsGrid.parentElement.classList.add('hidden');
        } else {
            companyResult.classList.add('hidden');
        }

        if (state === 'loading') {
            loadingState.classList.remove('hidden');
        } else if (state === 'error') {
            errorState.classList.remove('hidden');
        } else if (state === 'content') {
            if (currentTab === 'news') {
                newsGrid.parentElement.classList.remove('hidden');
            } else {
                companyResult.classList.remove('hidden');
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    // 기업개황 검색
    async function fetchCompanyOverview() {
        const corpCode = corpCodeInput.value.trim();
        if (corpCode.length !== 8 || isNaN(corpCode)) {
            alert('고유번호 8자리를 숫자로 입력해주세요.');
            return;
        }

        showState('loading');

        try {
            const response = await fetch(`/api/company?corp_code=${corpCode}`);
            const data = await response.json();

            if (data.success) {
                renderCompanyDetails(data.data);
                showState('content');
            } else {
                throw new Error(data.error || '기업 정보를 찾을 수 없습니다.');
            }
        } catch (error) {
            console.error('Company API Error:', error);
            showState('error');
            errorState.querySelector('p').innerText = error.message;
        }
    }

    function renderCompanyDetails(data) {
        const fields = [
            { label: '정식명칭', value: data.corp_name },
            { label: '영문명칭', value: data.corp_name_eng },
            { label: '종목명(약식)', value: data.stock_name },
            { label: '종목코드', value: data.stock_code },
            { label: '대표자명', value: data.ceo_nm },
            { label: '법인구분', value: data.corp_cls === 'Y' ? '유가증권' : data.corp_cls === 'K' ? '코스닥' : data.corp_cls === 'N' ? '코넥스' : '기타' },
            { label: '법인등록번호', value: data.jurir_no },
            { label: '사업자등록번호', value: data.bizr_no },
            { label: '주소', value: data.adres },
            { label: '홈페이지', value: data.hm_url ? `<a href="${data.hm_url.startsWith('http') ? data.hm_url : 'http://' + data.hm_url}" target="_blank">${data.hm_url}</a>` : '-' },
            { label: '전화번호', value: data.phn_no },
            { label: '팩스번호', value: data.fax_no },
            { label: '업종코드', value: data.induty_code },
            { label: '설립일', value: data.est_dt },
            { label: '결산월', value: data.acc_mt }
        ];

        companyResult.innerHTML = `
            <div class="company-info-grid">
                ${fields.map(f => `
                    <div class="info-item">
                        <div class="info-label">${f.label}</div>
                        <div class="info-value">${f.value || '-'}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    corpSearchBtn.addEventListener('click', fetchCompanyOverview);
    corpCodeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') fetchCompanyOverview();
    });

    // 날씨 정보 가져오기
    async function fetchWeather() {
        try {
            const response = await fetch('/api/weather');
            const data = await response.json();
            
            if (data.success && data.data) {
                renderWeather(data.data);
            } else {
                throw new Error('Weather data failed');
            }
        } catch (error) {
            console.error('Error fetching weather:', error);
            weatherList.innerHTML = '날씨 정보를 불러올 수 없습니다.';
        }
    }

    function renderWeather(topCities) {
        weatherList.innerHTML = '';
        
        // 데이터가 충분히 화면을 채우도록 반복 (최소 10개 이상 도시가 되도록)
        let citiesToDisplay = [...topCities];
        while (citiesToDisplay.length < 20) {
            citiesToDisplay = [...citiesToDisplay, ...topCities];
        }
        
        citiesToDisplay.forEach(city => {
            const temp = city.Temperature?.Metric?.Value || city.Temperature?.Value || 0;
            const unit = city.Temperature?.Metric?.Unit || city.Temperature?.Unit || 'C';
            const weatherText = city.WeatherText || '';
            const cityName = city.EnglishName || '';

            const item = document.createElement('div');
            item.className = 'weather-item';
            item.innerHTML = `
                <span class="text-sm">${cityName}</span>
                <span class="weather-temp">${temp}°${unit}</span>
                <span class="text-xs" style="opacity:0.8;">${weatherText}</span>
            `;
            weatherList.appendChild(item);
        });
    }

    // 뉴스 검색 기능
    const handleSearch = () => {
        const query = searchInput.value.trim();
        if (query) {
            currentKeyword = query;
            currentTab = 'news';
            navItems.forEach(i => i.classList.remove('active'));
            newsSection.classList.remove('hidden');
            companySection.classList.add('hidden');
            fetchNews();
        }
    };

    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });

    // 새로고침 버튼
    refreshBtn.addEventListener('click', () => {
        const icon = refreshBtn.querySelector('i');
        icon.style.transition = 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
        icon.style.transform = 'rotate(360deg)';
        setTimeout(() => { icon.style.transform = 'rotate(0deg)'; icon.style.transition = 'none'; }, 600);
        fetchNews();
    });

    // 엑셀 저장
    excelBtn.addEventListener('click', () => {
        if (currentNewsItems.length === 0) {
            alert('저장할 뉴스 데이터가 없습니다.');
            return;
        }

        const dataToExport = currentNewsItems.map(item => ({
            '출처': item.source,
            '제목': item.title,
            '발행일시': `${item.dateObj.getFullYear()}-${String(item.dateObj.getMonth() + 1).padStart(2, '0')}-${String(item.dateObj.getDate()).padStart(2, '0')} ${String(item.dateObj.getHours()).padStart(2, '0')}:${String(item.dateObj.getMinutes()).padStart(2, '0')}`,
            '링크': item.link
        }));

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "News_List");

        const today = new Date().toISOString().split('T')[0];
        const filename = `NICE_News_${currentKeyword}_${today}.xlsx`;
        XLSX.writeFile(workbook, filename);
    });

    retryBtn.addEventListener('click', () => {
        if (currentTab === 'news') fetchNews();
        else fetchCompanyOverview();
    });

    function processNews(newsItems) {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

        return newsItems
            .map(item => ({
                ...item,
                dateObj: new Date(item.pubDate)
            }))
            .filter(item => !isNaN(item.dateObj.getTime()) && item.dateObj >= threeMonthsAgo)
            .sort((a, b) => b.dateObj - a.dateObj);
    }

    async function fetchNews() {
        showState('loading');
        
        try {
            const response = await fetch(`/api/news?q=${encodeURIComponent(currentKeyword)}`);
            const data = await response.json();
            
            if (data.success) {
                currentNewsItems = processNews(data.data);
                renderNews(currentNewsItems);
                showState('content');
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Error fetching news:', error);
            showState('error');
        }
    }

    function renderNews(newsItems) {
        newsGrid.innerHTML = '';
        
        if (newsItems.length === 0) {
            newsGrid.innerHTML = `
                <div class="error-state" style="grid-column: 1 / -1; border:none; background:transparent;">
                    <p>최근 3개월 이내의 검색 결과가 없습니다.</p>
                </div>
            `;
            return;
        }

        newsItems.forEach((item, index) => {
            const date = item.dateObj;
            const formattedDate = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

            const escapeHtml = (unsafe) => {
                return (unsafe || '').toString()
                    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
            };

            const card = document.createElement('div');
            card.className = 'news-card';
            // Staggered animation delay
            card.style.animationDelay = `${index * 0.05}s`;
            
            card.innerHTML = `
                <div class="news-meta">
                    <span class="source-tag">${escapeHtml(item.source)}</span>
                    <button class="share-trigger" title="공유하기">
                        <i data-lucide="share-2" size="16"></i>
                    </button>
                </div>
                <a href="${item.link}" target="_blank" rel="noopener noreferrer" style="text-decoration:none; color:inherit; flex:1;">
                    <h3 class="news-title">${escapeHtml(item.title)}</h3>
                </a>
                <div class="news-footer">
                    <span class="news-date">${escapeHtml(formattedDate)}</span>
                    <i data-lucide="external-link" size="14"></i>
                </div>
            `;
            
            const shareTrigger = card.querySelector('.share-trigger');
            shareTrigger.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                handleShare(item.title, item.link);
            });

            newsGrid.appendChild(card);
        });

        lucide.createIcons();
    }

    async function handleShare(title, url) {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: title,
                    text: `[NICE News Hub] ${title}`,
                    url: url,
                });
            } catch (err) {
                if (err.name !== 'AbortError') copyToClipboard(url);
            }
        } else {
            copyToClipboard(url);
        }
    }

    function copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            alert('기사 링크가 복사되었습니다!');
        });
    }

    function startAutoRefresh() {
        if (autoRefreshInterval) clearInterval(autoRefreshInterval);
        autoRefreshInterval = setInterval(() => {
            if (currentTab === 'news') fetchNews();
        }, 10 * 60 * 1000);
    }

    fetchNews();
    fetchWeather(); // 날씨 정보 초기화
    startAutoRefresh();
});
