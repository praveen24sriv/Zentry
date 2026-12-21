import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { login as authLogin } from "../store/authSlice";
import { Button, Input, Logo } from "./index";
import { useDispatch } from "react-redux";
import authService from "../appwrite/auth";
import { useForm } from "react-hook-form";

function Login() {
  const {state} = useLocation();
  const dispatch = useDispatch();
  const { register, handleSubmit, formState: {isSubmitting} } = useForm();
  const [error, setError] = useState("");

  const login = async (data) => {
    setError("");
    try {
      const session = await authService.login(data);
      if (session) {
        const userData = await authService.getCurrentUser();
        if (userData) dispatch(authLogin({ userData }));
        else setError("Session unavailable. Please sign in again.");
      }
    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <div className="auth"><div className="art" aria-hidden="true"></div><div>
        <h2 className="text-center text-2xl font-bold leading-tight">
          Welcome back
        </h2>
        <p className="mt-2 text-center text-base text-black/60">
          New to Zentry?&nbsp;
          <Link state={state}
            to="/signup"
            className="font-medium text-primary transition-all duration-200 hover:underline"
          >
            Sign Up
          </Link>
        </p>
        {error && <p className="text-red-600 mt-8 text-center">{error}</p>}
        <form onSubmit={handleSubmit(login)} className="mt-8">
          <div className="space-y-5">
            <Input
              label="Email: "
              placeholder="Enter your email"
              type="email" required
              {...register("email", {
                required: true,

              })}
            />
            <Input
              label="Password: "
              type="password" minLength={8} required
              placeholder="At least 8 characters"
              {...register("password", {
                required: true,
              })}
            />
            <Button disabled={isSubmitting} type="submit" className="w-full">
              Sign in
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Login;
