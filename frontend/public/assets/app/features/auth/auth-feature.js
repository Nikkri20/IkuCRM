function createAuthPage(repositories, runtime) {
  const {
    APP_CONFIG,
    applyTheme,
    getApiErrorMessage,
    getStoredAccent,
    getStoredTheme,
    goToRoute
  } = runtime;

  return function authPageFactory() {
    return {
      theme: getStoredTheme(),
      accent: getStoredAccent(),
      email: "",
      password: "",
      isCodeStep: false,
      code: Array.from({ length: APP_CONFIG.auth.codeLength }, () => ""),
      isSubmitting: false,
      isBootstrapping: false,
      submitError: "",

      async init() {
        applyTheme(this.theme, this.accent);
        this.isBootstrapping = true;
        this.submitError = "";

        try {
          const auth = await repositories.authRepository.getBootstrapData();
          this.email = auth.demoEmail || "";
          this.password = auth.demoPassword || "";
          this.code = Array.from({ length: auth.codeLength || APP_CONFIG.auth.codeLength }, () => "");
        } catch (error) {
          this.submitError = getApiErrorMessage(
            error,
            "Не удалось подготовить вход. Проверьте соединение и попробуйте снова."
          );
        } finally {
          this.isBootstrapping = false;
        }
      },

      get canSubmit() {
        if (this.isSubmitting || this.isBootstrapping) {
          return false;
        }

        if (!this.isCodeStep) {
          return Boolean(this.email.trim() && this.password.trim());
        }

        return this.code.every((digit) => digit.trim().length === 1);
      },

      async submit() {
        this.submitError = "";

        if (!this.isCodeStep) {
          this.isSubmitting = true;

          try {
            await repositories.authRepository.requestLoginCode({
              email: this.email.trim(),
              password: this.password.trim()
            });

            this.isCodeStep = true;
            this.$nextTick(() => this.focusCode(0));
          } catch (error) {
            this.submitError = getApiErrorMessage(
              error,
              "Не удалось отправить код входа. Попробуйте снова."
            );
          } finally {
            this.isSubmitting = false;
          }

          return;
        }

        if (!this.canSubmit) {
          return;
        }

        this.isSubmitting = true;

        try {
          await repositories.authRepository.verifyLoginCode({
            email: this.email.trim(),
            code: this.code.join("")
          });

          goToRoute(APP_CONFIG.routes.organizer);
        } catch (error) {
          this.submitError = getApiErrorMessage(
            error,
            "Не удалось подтвердить код. Попробуйте снова."
          );
        } finally {
          this.isSubmitting = false;
        }
      },

      clearSubmitError() {
        this.submitError = "";
      },

      onCodeInput(index, event) {
        this.clearSubmitError();
        const value = (event.target.value || "").replace(/\D+/g, "").slice(0, 1);
        this.code[index] = value;
        event.target.value = value;

        if (value) {
          this.focusNextAvailable(index + 1);
        }
      },

      onCodePaste(index, event) {
        event.preventDefault();
        this.clearSubmitError();

        const pastedText = event.clipboardData?.getData("text") ?? "";
        const digits = pastedText.replace(/\D+/g, "").slice(0, this.code.length - index);

        if (!digits) {
          return;
        }

        digits.split("").forEach((digit, offset) => {
          if (this.code[index + offset] !== undefined) {
            this.code[index + offset] = digit;
          }
        });

        this.$nextTick(() => {
          if (this.canSubmit) {
            this.focusCode(this.code.length - 1);
            return;
          }

          this.focusNextAvailable(index + digits.length);
        });
      },

      onCodeKeydown(index, event) {
        if (event.key === "Backspace" && !this.code[index] && index > 0) {
          event.preventDefault();
          this.focusCode(index - 1);
        }

        if (event.key === "ArrowLeft" && index > 0) {
          event.preventDefault();
          this.focusCode(index - 1);
        }

        if (event.key === "ArrowRight" && index < this.code.length - 1) {
          event.preventDefault();
          this.focusCode(index + 1);
        }
      },

      focusNextAvailable(startIndex) {
        const nextIndex = this.code.findIndex((digit, index) => index >= startIndex && !digit.trim());

        if (nextIndex !== -1) {
          this.focusCode(nextIndex);
          return;
        }

        this.focusCode(this.code.length - 1);
      },

      focusCode(index) {
        const inputs = this.$root.querySelectorAll("[data-code-cell]");
        inputs[index]?.focus();
      }
    };
  };
}

export { createAuthPage };
