import { useState } from "react";
import toast from "react-hot-toast";
import Loader from "../components/loader";
import { useNavigate } from "react-router-dom";
import { sendOtp as sendOtpApi, validateOtp as validateOtpApi } from "../api/auth";
import { getErrorMessage } from "../api/errors";
import {
    isValidEmail,
    validateOtp,
    validatePassword,
} from "../utils/validators";

export default function ForgetPassword() {
    const [otpSent, setOtpSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [email, setEmail] = useState("");
    const navigate = useNavigate();

    async function resetPassword() {
        const otpError = validateOtp(otp);
        if (otpError) {
            toast.error(otpError);
            return;
        }

        const passwordError = validatePassword(newPassword);
        if (passwordError) {
            toast.error(passwordError);
            return;
        }

        if (newPassword !== confirmPassword) {
            toast.error("Passwords do not match!");
            return;
        }

        setLoading(true);
        try {
            await validateOtpApi({
                otp: otp.trim(),
                newPassword,
                email: email.trim(),
            });
            toast.success("Password reset successful!");
            navigate("/login");
        } catch (err) {
            toast.error(getErrorMessage(err, "Error resetting password.. try again!"));
        } finally {
            setLoading(false);
        }
    }

    async function sendOtp() {
        const emailError = isValidEmail(email);
        if (emailError) {
            toast.error(emailError);
            return;
        }

        setLoading(true);        

        try {
            await sendOtpApi(email.trim());
            toast.success("If this email is registered, an OTP was sent.");
            setOtpSent(true);
        } catch (err) {
            toast.error(getErrorMessage(err, "Error sending OTP.. try again!"));
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
            {loading && <Loader />}

            <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
                
                {/* Title */}
                <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">
                    {otpSent ? "Reset Password" : "Forgot Password"}
                </h2>

                {/* STEP 1 */}
                {!otpSent && (
                    <div className="space-y-4">
                        <input
                            type="email"
                             value={email}
                            placeholder="Enter your email"
                            className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            onChange={(e) => setEmail(e.target.value)}
                        />

                        <button
                            onClick={sendOtp}
                            disabled={loading}
                            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition duration-200 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Send OTP
                        </button>
                    </div>
                )}

                {/* STEP 2 */}
                {otpSent && (
                    <div className="space-y-4">
                        <input
                            type="text"
                            value={otp}
                            placeholder="Enter 6-digit OTP"
                            className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            onChange={(e) => setOtp(e.target.value)}
                        />

                        <div>
                            <input
                                type="password"
                                value={newPassword}
                                placeholder="New password"
                                className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                            <p className="mt-1 text-xs text-gray-500">Must be 8–72 characters.</p>
                        </div>

                        <input
                            type="password"
                            value={confirmPassword}
                            placeholder="Confirm password"
                            className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            onChange={(e) => setConfirmPassword(e.target.value)}
                        />

                        <button
                            onClick={resetPassword}
                            disabled={loading}
                            className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition duration-200 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Reset Password
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}