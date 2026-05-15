document.addEventListener('DOMContentLoaded', () => {
    const tabLogin = document.getElementById('tab-login');
    const tabSignup = document.getElementById('tab-signup');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');

    // 탭 전환 로직
    tabLogin.addEventListener('click', () => {
        tabLogin.classList.add('active');
        tabSignup.classList.remove('active');
        loginForm.classList.remove('hidden');
        signupForm.classList.add('hidden');
    });

    tabSignup.addEventListener('click', () => {
        tabSignup.classList.add('active');
        tabLogin.classList.remove('active');
        signupForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
    });

    // 회원가입 처리
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const employee_id = document.getElementById('signup-id').value;
        const name = document.getElementById('signup-name').value;
        const phone = document.getElementById('signup-phone').value;

        try {
            const response = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ employee_id, name, phone })
            });
            const data = await response.json();

            if (data.success) {
                alert('회원가입이 완료되었습니다. 로그인해주세요.');
                tabLogin.click();
            } else {
                alert(data.error || '회원가입에 실패했습니다.');
            }
        } catch (error) {
            console.error('Signup error:', error);
            alert('서버 오류가 발생했습니다.');
        }
    });

    // 로그인 처리
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const employee_id = document.getElementById('login-id').value;
        const name = document.getElementById('login-name').value;

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ employee_id, name })
            });
            const data = await response.json();

            if (data.success) {
                localStorage.setItem('nice_user', JSON.stringify(data.user));
                window.location.href = '/index.html';
            } else {
                alert(data.error || '로그인에 실패했습니다.');
            }
        } catch (error) {
            console.error('Login error:', error);
            alert('서버 오류가 발생했습니다.');
        }
    });
});
