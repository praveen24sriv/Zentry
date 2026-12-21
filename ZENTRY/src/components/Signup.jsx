import React, { useState } from "react";
import authService from "../appwrite/auth";
import { Link, useLocation } from "react-router-dom";
import { login } from "../store/authSlice";
import { Button, Input, Logo } from "./index.js";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";

function Signup() {
  const {state} = useLocation();
  const [error, setError] = useState("");
  const dispatch = useDispatch();
  const { register, handleSubmit, formState: {isSubmitting} } = useForm();

  const [check,setCheck]=useState(null);
  const [start]=useState(Date.now);
  const create = async (data) => {
    if (data.website) return;
    if (!check && (Date.now()-start<2000 || Number(sessionStorage.getItem("signup-errors"))>=2)){
      setCheck([1+Math.floor(Math.random()*9),1+Math.floor(Math.random()*9)]);
      return;
    }
    if(check && Number(data.answer)!==check[0]+check[1])return setError("Check the sum and try again.");
    setError("");
    try {
      const userData = await authService.createAccount(data);
      if (userData) {
        const userData = await authService.getCurrentUser();
        if (userData) dispatch(login({ userData }));
        else setError("Session unavailable. Please sign in again.");
      }
    } catch (error) {
      sessionStorage.setItem("signup-errors", String(Number(sessionStorage.getItem("signup-errors"))+1));
      setError(error.message);
    }
  };

  return (
    <div className="auth"><div className="art" aria-hidden="true"></div><div>
        <h2 className="text-center text-2xl font-bold leading-tight">
          Join Zentry
        </h2>
        <p className="mt-2 text-center text-base text-black/60">
          Already have an account?&nbsp;
          <Link state={state}
            to="/login"
            className="font-medium text-primary transition-all duration-200 hover:underline"
          >
            Sign In
          </Link>
        </p>
        {error && <p className="text-red-600 mt-8 text-center">{error}</p>}

        <form onSubmit={handleSubmit(create)}>
          <input type="text" hidden tabIndex={-1} autoComplete="off" {...register("website")} />
          <div className="space-y-5">
            <Input
              label="Full Name: "
              required placeholder="Enter your full name"
              {...register("name", {
                required: true,
              })}
            />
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
            {check&&<Input label={"Quick check: "+check.join(" + ")+" = ?"} type="number" required {...register("answer")}/>}
            <Button disabled={isSubmitting} type="submit" className="w-full">
              Create Account
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Signup;
