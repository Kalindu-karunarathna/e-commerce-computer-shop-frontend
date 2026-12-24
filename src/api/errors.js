const DEFAULT_FALLBACK = "Something went wrong. Please try again.";

export function getErrorMessage(error, fallback = DEFAULT_FALLBACK) {
  if (!error) {
    return fallback;
  }

  const response = error.response;

  if (response) {
    const data = response.data;

    if (response.status === 429) {
      if (typeof data?.message === "string" && data.message.trim()) {
        return data.message;
      }
      return "Too many requests. Please wait a moment and try again.";
    }

    if (
      Array.isArray(data?.errors) &&
      data.errors.length > 0 &&
      typeof data.errors[0]?.message === "string" &&
      data.errors[0].message.trim()
    ) {
      return data.errors[0].message;
    }

    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }

    return fallback;
  }

  if (
    error.code === "ERR_NETWORK" ||
    error.code === "ECONNABORTED" ||
    error.code === "ETIMEDOUT" ||
    (error.isAxiosError && !error.response && error.request)
  ) {
    return "Cannot reach the server. Please check your connection and try again.";
  }

  if (
    !error.isAxiosError &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }

  return fallback;
}

export function getFieldErrors(error) {
  const fieldErrors = {};
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) {
    return fieldErrors;
  }
  list.forEach((item) => {
    if (
      item &&
      typeof item.field === "string" &&
      item.field.trim() &&
      typeof item.message === "string" &&
      item.message.trim()
    ) {
      fieldErrors[item.field.trim()] = item.message.trim();
    }
  });
  return fieldErrors;
}
