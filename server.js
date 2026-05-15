// 확인 필요: 구글 뉴스 RSS의 응답 형태에 맞게 필드명 파싱 구조를 작성했습니다.
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Parser = require('rss-parser');
const path = require('path');
const axios = require('axios'); // 추가
const { createClient } = require('@supabase/supabase-js');

const app = express();
const port = 3000;
const parser = new Parser();

// Supabase 설정
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 확인 필요: 사용자가 제공한 API 키를 사용하여 AccuWeather 정보를 가져옵니다.
const WEATHER_API_KEY = process.env.WEATHER_API_KEY;
const DART_API_KEY = process.env.DART_API_KEY;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.post('/api/auth/signup', async (req, res) => {
    try {
        const { employee_id, name, phone } = req.body;
        if (!employee_id || !name) {
            return res.status(400).json({ success: false, error: '사번과 이름을 모두 입력해주세요.' });
        }

        const { data, error } = await supabase
            .from('users')
            .insert([{ employee_id, name, phone }])
            .select();

        if (error) {
            if (error.code === '23505') return res.status(400).json({ success: false, error: '이미 등록된 사번입니다.' });
            throw error;
        }

        res.json({ success: true, data: data[0] });
    } catch (error) {
        console.error('Signup Error:', error.message);
        res.status(500).json({ success: false, error: '회원가입에 실패했습니다.' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { employee_id, name } = req.body;
        if (!employee_id || !name) {
            return res.status(400).json({ success: false, error: '사번과 이름을 모두 입력해주세요.' });
        }

        const { data: user, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('employee_id', employee_id)
            .eq('name', name)
            .single();

        if (userError || !user) {
            return res.status(401).json({ success: false, error: '회원 정보가 일치하지 않습니다.' });
        }

        // 로그인 이력 기록
        const { error: historyError } = await supabase
            .from('login_history')
            .insert([{ user_id: user.id, employee_id: user.employee_id }]);

        if (historyError) console.error('Login History Error:', historyError.message);

        res.json({ success: true, user });
    } catch (error) {
        console.error('Login Error:', error.message);
        res.status(500).json({ success: false, error: '로그인에 실패했습니다.' });
    }
});

app.get('/api/weather', async (req, res) => {
    try {
        const response = await axios.get('http://dataservice.accuweather.com/currentconditions/v1/topcities/50', {
            params: { apikey: WEATHER_API_KEY, language: 'ko-kr' },
            timeout: 5000
        });
        res.json({ success: true, data: response.data });
    } catch (error) {
        console.error('Weather API Error:', error.message);
        // API 호출 실패 시 데모용 더미 데이터 반환 (티커 작동 확인용)
        const mockData = [
            { EnglishName: 'Seoul', Temperature: { Metric: { Value: 24, Unit: 'C' } }, WeatherText: '맑음' },
            { EnglishName: 'New York', Temperature: { Metric: { Value: 18, Unit: 'C' } }, WeatherText: '흐림' },
            { EnglishName: 'London', Temperature: { Metric: { Value: 15, Unit: 'C' } }, WeatherText: '비' },
            { EnglishName: 'Tokyo', Temperature: { Metric: { Value: 22, Unit: 'C' } }, WeatherText: '구름 조금' },
            { EnglishName: 'Paris', Temperature: { Metric: { Value: 19, Unit: 'C' } }, WeatherText: '쾌청' }
        ];
        res.json({ success: true, data: mockData, isMock: true });
    }
});

app.get('/api/company', async (req, res) => {
    try {
        const { corp_code } = req.query;
        if (!corp_code || corp_code.length !== 8) {
            return res.status(400).json({ success: false, error: '올바른 고유번호 8자리를 입력해주세요.' });
        }

        const response = await axios.get('https://opendart.fss.or.kr/api/company.json', {
            params: { crtfc_key: DART_API_KEY, corp_code }
        });

        if (response.data.status === '000') {
            res.json({ success: true, data: response.data });
        } else {
            res.json({ success: false, error: response.data.message });
        }
    } catch (error) {
        console.error('DART API Error:', error.message);
        res.status(500).json({ success: false, error: '기업 정보를 가져오지 못했습니다.' });
    }
});

app.get('/api/news', async (req, res) => {
    try {
        const keyword = req.query.q || '나이스평가정보';
        // URL 인코딩 및 RSS URL 조합
        const encodedKeyword = encodeURIComponent(keyword);
        const rssUrl = `https://news.google.com/rss/search?q=${encodedKeyword}&hl=ko&gl=KR&ceid=KR:ko`;
        
        const feed = await parser.parseURL(rssUrl);
        
        // 원하는 데이터만 추출
        const newsItems = feed.items.map(item => ({
            title: item.title,
            link: item.link,
            pubDate: item.pubDate,
            source: item.source || '출처 확인 필요'
        }));
        
        res.json({ success: true, data: newsItems });
    } catch (error) {
        console.error('Error fetching news:', error);
        res.status(500).json({ success: false, error: '뉴스를 가져오는데 실패했습니다.' });
    }
});

// 모든 다른 요청은 index.html 제공
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});
