import { data, Form, useNavigation } from "react-router";
import { validateText } from "../.server/validation";
import { addTask, getTasks, updateTask, deleteTask } from "../models/taskdb"; // Crud operation
import {
  getSession,
  commitSession,
  setErrorMessage,
  setSuccessMessage,
} from "../.server/session";
import { useEffect, useRef } from "react";
import EmptyIcon from "../component/Icon";

export function meta() {
  return [
    { title: "Todo Mongodb" },
    { name: "description", content: "Welcome to React Router!" },
  ];
}

export async function action({ request }) {
  let session = await getSession(request.headers.get("Cookie"));
  let formData = await request.formData();
  let action = formData.get("_action");

  switch (action) {
    case "create": {
      let task = formData.get("title");

      const taskDoc = {
        task: task,
        completed: false,
        createdAt: new Date(),
      };

      let fieldErrors = {
        task: validateText(task),
      };

      if (Object.values(fieldErrors).some(Boolean)) {
        return { fieldErrors };
      }

      let result = await addTask(taskDoc);

      if (result.acknowledged) {
        setSuccessMessage(session, "Task added successfully!");
      } else {
        setErrorMessage(session, "Failed to add task");
      }
      break;
    }

    case "edit": {
      let id = formData.get("id");
      let completed = formData.get("completed") === "on";

      let results = await updateTask(id, { completed });

      if (results.modifiedCount > 0) {
        setSuccessMessage(session, "Task Updated!");
      } else {
        setErrorMessage(session, "Failed to update task");
      }
      break;
    }

    case "delete": {
      let id = formData.get("id");

      let result = await deleteTask(id);

      if (result.deletedCount > 0) {
        setSuccessMessage(session, "Task deleted!");
      } else {
        setErrorMessage(session, "Failed to delete task");
      }
      break;
    }
  }

  return data(
    { ok: true },
    {
      headers: {
        "Set-Cookie": await commitSession(session),
      },
    }
  );
}

export async function loader({ request }) {
  let results = await getTasks();

  let tasks = results.map((item) => {
    return {
      ...item,
      _id: item._id.toString(), // Convert ObjectId to string for UI
    };
  });
  console.log({ tasks });

  return { tasks };
}

export default function Home({ actionData, loaderData }) {
  const fieldErrors = actionData?.fieldErrors || {};
  let tasks = loaderData?.tasks || [];
  let navigation = useNavigation();

  let isSubmitting = navigation.state === "submitting";
  let isLoading = navigation.state === "loading";

  let optimisticTask;

  if (
    (isSubmitting || isLoading) &&
    navigation.formData?.get("_action") === "create"
  ) {
    optimisticTask = {
      _id: "optimistic-" + Date.now(),
      task: navigation.formData.get("title"),
      completed: false,
      optimistic: true,
    };
  }

  let formRef = useRef(null);

  useEffect(() => {
    formRef.current.reset();
  }, [isSubmitting]);

  return (
    <div className="flex flex-col bg-[url('/images/bg-desktop-dark.jpg')] bg-cover bg-center">
      <h1 className="text-3xl text-pink-500 font-semibold text-center mt-20">
        TODO APP
      </h1>

      <main className="w-full h-[60vh] relative flex flex-col items-center gap-6 p-6">
        {/* Add Task Form */}
        <Form
          method="post"
          ref={formRef}
          className="w-full max-w-xl flex gap-2 mt-40"
        >
          <div className="flex flex-col gap-2 flex-1">
            <input
              type="text"
              name="title"
              aria-label="Enter task"
              placeholder="Enter task"
              className="w-full text-xl text-black px-4 py-3 rounded-lg shadow-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input type="hidden" name="_action" value="create" />
            {fieldErrors?.task && (
              <span className="text-red-500">{fieldErrors.task}</span>
            )}
          </div>
        </Form>

        {/* Task List */}
        <div className="w-full max-w-xl mt-50">
          <h1 className="text-2xl font-bold text-white mb-4">My Tasks</h1>
          <ul className="space-y-3">
            {optimisticTask && (
              <li
                key={optimisticTask._id}
                className="flex items-center gap-3 bg-gray-700 p-3 rounded-lg shadow opacity-70"
              >
                <input type="checkbox" disabled className="h-5 w-5" />
                <label className="flex-1 text-gray-300 italic">
                  {optimisticTask.task}
                </label>
              </li>
            )}

            {tasks.length > 0 ? (
              tasks.map((task) => (
                <li
                  key={task._id}
                  className="flex items-center gap-3 bg-gray-800 p-3 rounded-lg shadow"
                >
                  {/* Edit / Toggle form */}
                  <Form
                    method="post"
                    className="flex flex-1 items-center gap-3"
                  >
                    <input type="hidden" name="_action" value="edit" />
                    <input type="hidden" name="id" value={task._id} />

                    <input
                      type="checkbox"
                      name="completed"
                      id={`task-${task._id}`}
                      defaultChecked={task.completed}
                      onChange={(e) => e.target.form.submit()}
                      className="h-5 w-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                    />

                    <label
                      htmlFor={`task-${task._id}`}
                      className={`flex-1 ${
                        task.completed
                          ? "line-through text-gray-400"
                          : "text-gray-200"
                      }`}
                    >
                      {task.task}
                    </label>
                  </Form>

                  {/* Delete form */}
                  <Form method="post">
                    <input type="hidden" name="_action" value="delete" />
                    <input type="hidden" name="id" value={task._id} />
                    <button
                      type="submit"
                      className="text-red-400 hover:text-red-600 transition"
                    >
                      🗑️
                    </button>
                  </Form>
                </li>
              ))
            ) : (
              <p className="text-gray-400">
                <EmptyIcon />
              </p>
            )}
          </ul>
        </div>
      </main>
    </div>
  );
}
