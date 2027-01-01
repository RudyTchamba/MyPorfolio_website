import { Head, useForm } from '@inertiajs/react';

export default function Login() {
    const form = useForm({ email: '', password: '' });
    return (
        <main className="login">
            <Head title="Sign in" />
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post('/admin/login', { onFinish: () => form.reset('password') });
                }}
            >
                <h1>Sign in</h1>
                <p className="muted">This area belongs to the site owner.</p>
                <div className="form-row">
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" autoComplete="username" required autoFocus value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                </div>
                <div className="form-row">
                    <label htmlFor="password">Password</label>
                    <input id="password" type="password" autoComplete="current-password" required value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} />
                </div>
                {form.errors.email ? <p className="error" role="alert">{form.errors.email}</p> : null}
                <button type="submit" className="btn primary" disabled={form.processing}>Sign in</button>
            </form>
        </main>
    );
}
