import express, { Response } from 'express';
import prisma, { logError } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { z } from 'zod';

const router = express.Router();

// Validation schemas
const createTodoSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
});

const updateTodoSchema = z.object({
  title: z.string().min(1, 'Title is required').optional(),
  description: z.string().optional(),
  completed: z.boolean().optional(),
});

// Create Todo
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const validatedData = createTodoSchema.parse(req.body);
    const { title, description } = validatedData;

    const todo = await prisma.todo.create({
      data: {
        title: title.trim(),
        description: description?.trim(),
        userId: req.userId,
      },
    });

    res.status(201).json({
      message: 'Todo created successfully',
      todo,
    });
  } catch (error: any) {
    await logError(error, 'Create todo error', req.userId, '/todos', 'POST');
    
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }

    res.status(500).json({ error: 'Failed to create todo' });
  }
});

// List Todos
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const todos = await prisma.todo.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      message: 'Todos retrieved successfully',
      todos,
    });
  } catch (error: any) {
    await logError(error, 'List todos error', req.userId, '/todos', 'GET');
    res.status(500).json({ error: 'Failed to retrieve todos' });
  }
});

// Get Single Todo
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const todo = await prisma.todo.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!todo) {
      res.status(404).json({ error: 'Todo not found' });
      return;
    }

    res.json({
      message: 'Todo retrieved successfully',
      todo,
    });
  } catch (error: any) {
    await logError(error, 'Get todo error', req.userId, `/todos/${req.params.id}`, 'GET');
    res.status(500).json({ error: 'Failed to retrieve todo' });
  }
});

// Update Todo
router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const validatedData = updateTodoSchema.parse(req.body);
    
    // Build update data object
    const updateData: any = {};
    if (validatedData.title !== undefined) {
      updateData.title = validatedData.title.trim();
    }
    if (validatedData.description !== undefined) {
      updateData.description = validatedData.description?.trim();
    }
    if (validatedData.completed !== undefined) {
      updateData.completed = validatedData.completed;
    }

    const todo = await prisma.todo.updateMany({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
      data: updateData,
    });

    if (todo.count === 0) {
      res.status(404).json({ error: 'Todo not found' });
      return;
    }

    const updatedTodo = await prisma.todo.findUnique({
      where: { id: req.params.id },
    });

    res.json({
      message: 'Todo updated successfully',
      todo: updatedTodo,
    });
  } catch (error: any) {
    await logError(error, 'Update todo error', req.userId, `/todos/${req.params.id}`, 'PUT');
    
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }

    res.status(500).json({ error: 'Failed to update todo' });
  }
});

// Delete Todo
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const todo = await prisma.todo.deleteMany({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (todo.count === 0) {
      res.status(404).json({ error: 'Todo not found' });
      return;
    }

    res.json({
      message: 'Todo deleted successfully',
    });
  } catch (error: any) {
    await logError(error, 'Delete todo error', req.userId, `/todos/${req.params.id}`, 'DELETE');
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

// Toggle Todo Completion
router.patch('/:id/toggle', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const todo = await prisma.todo.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!todo) {
      res.status(404).json({ error: 'Todo not found' });
      return;
    }

    const updatedTodo = await prisma.todo.update({
      where: { id: todo.id },
      data: { completed: !todo.completed },
    });

    res.json({
      message: 'Todo status updated successfully',
      todo: updatedTodo,
    });
  } catch (error: any) {
    await logError(error, 'Toggle todo error', req.userId, `/todos/${req.params.id}/toggle`, 'PATCH');
    res.status(500).json({ error: 'Failed to toggle todo status' });
  }
});

export default router;
